import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, log_audit
from app.audio.pipeline import process_audio_file
from app.vibration.pipeline import process_vibration_samples, VibrationProcessingResult
from app.ml.hybrid import evaluate_hybrid_anomaly
from app.core.config import get_settings
from app.database.session import get_db
from app.ml.anomaly import MODEL_VERSION, evaluate_recording_against_baseline
from app.models import (
    AcousticBaseline,
    AnomalyEvent,
    ApplicationSetting,
    AssetStatus,
    AudioRecording,
    BaselineVersion,
    ExtractedFeature,
    ExtractedVibrationFeature,
    Inspection,
    Notification,
    PriorityAssessment,
    PumpAsset,
    RecordingQualityReport,
    User,
    VibrationQualityReport,
    VibrationRecording,
    WorkOrder,
)
from app.priority.engine import DEFAULT_PRIORITY_WEIGHTS, compute_community_priority
from app.schemas.schemas import (
    AnomalyEventOut,
    AudioRecordingOut,
    ExtractedFeatureOut,
    InspectionCreate,
    InspectionOut,
)
from app.services.storage import get_storage_provider

router = APIRouter(tags=["Inspections & Audio"])
settings = get_settings()

ALLOWED_EXTENSIONS = {".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac"}


def _get_priority_weights(db: Session) -> dict[str, float]:
    setting = db.query(ApplicationSetting).filter(ApplicationSetting.key == "priority_weights").first()
    if setting and isinstance(setting.value, dict):
        return setting.value
    return DEFAULT_PRIORITY_WEIGHTS


def _run_screening_and_priority(
    db: Session,
    pump: PumpAsset,
    inspection: Inspection,
    recording: AudioRecording,
    quality_classification: str,
    feature_vector: list[float],
    feature_names: list[str],
    vib_result: Optional[VibrationProcessingResult] = None,
) -> AnomalyEvent:
    baseline = db.query(AcousticBaseline).filter(AcousticBaseline.pump_id == pump.id).first()
    active_version = None
    if baseline and baseline.active_version_id:
        active_version = db.query(BaselineVersion).filter(BaselineVersion.id == baseline.active_version_id).first()

    recent_events = (
        db.query(AnomalyEvent)
        .filter(AnomalyEvent.pump_id == pump.id, AnomalyEvent.anomaly_score.isnot(None))
        .order_by(AnomalyEvent.created_at.desc())
        .limit(5)
        .all()
    )
    recent_scores = [e.anomaly_score for e in reversed(recent_events) if e.anomaly_score is not None]

    if vib_result is not None:
        hybrid_res = evaluate_hybrid_anomaly(
            audio_quality=quality_classification,
            vibration_quality=vib_result.quality.classification,
            audio_features=feature_vector,
            vibration_features=vib_result.feature_vector,
            audio_feature_names=feature_names,
            vibration_feature_names=vib_result.feature_names,
            baseline_audio_mean=active_version.feature_mean if active_version else None,
            baseline_audio_std=active_version.feature_std if active_version else None,
            baseline_vibration_mean=active_version.vibration_feature_mean if active_version else None,
            baseline_vibration_std=active_version.vibration_feature_std if active_version else None,
            is_baseline_ready=baseline is not None and baseline.approved_sample_count >= (baseline.min_samples_required if baseline else settings.PROVISIONAL_BASELINE_MIN_SAMPLES),
            approved_sample_count=baseline.approved_sample_count if baseline else 0,
            min_samples_required=baseline.min_samples_required if baseline else settings.PROVISIONAL_BASELINE_MIN_SAMPLES,
        )

        anomaly_score = hybrid_res.combined_score
        audio_score = hybrid_res.audio_score
        vibration_score = hybrid_res.vibration_score
        modality_status = hybrid_res.modality_status
        confidence_level = hybrid_res.confidence_level
        fusion_method = "weighted_sensor_fusion"
        explanation = " ".join(hybrid_res.screening_notes)
        feature_deviations = {item["feature"]: item for item in hybrid_res.primary_contributors}
        reliability_indicator = f"Confidence: {confidence_level} ({modality_status})"
        
        if hybrid_res.status == "HIGH_RISK_ANOMALY":
            category = "SIGNIFICANT_DEVIATION"
            recommended_action = "Priority physical inspection required"
        elif hybrid_res.status == "SUSPICIOUS":
            category = "MILD_DEVIATION"
            recommended_action = "Close acoustic & vibration monitoring"
        elif hybrid_res.status == "NORMAL":
            category = "NORMAL"
            recommended_action = "Standard routine inspection cycle"
        else:
            category = "INSUFFICIENT_BASELINE"
            recommended_action = "Continue baseline calibration samples"
        is_repeated = len(recent_scores) >= 2 and all(s > 0.6 for s in recent_scores[-2:])
    else:
        screening = evaluate_recording_against_baseline(
            feature_vector=feature_vector,
            feature_names=feature_names,
            quality_classification=quality_classification,
            baseline_status=baseline.status if baseline else "NOT CREATED",
            baseline_sample_count=baseline.approved_sample_count if baseline else 0,
            min_samples_required=baseline.min_samples_required if baseline else settings.PROVISIONAL_BASELINE_MIN_SAMPLES,
            feature_mean=active_version.feature_mean if active_version else None,
            feature_std=active_version.feature_std if active_version else None,
            model_artifact_path=active_version.model_artifact_path if active_version else None,
            recent_anomaly_scores=recent_scores,
        )
        anomaly_score = screening.anomaly_score
        audio_score = screening.anomaly_score
        vibration_score = None
        modality_status = "AUDIO_ONLY"
        confidence_level = "MODERATE"
        fusion_method = "audio_isolation_forest"
        explanation = screening.explanation
        feature_deviations = screening.feature_deviations
        reliability_indicator = screening.reliability_indicator
        category = screening.category
        recommended_action = screening.recommended_action
        is_repeated = screening.is_repeated_deviation

    event = AnomalyEvent(
        pump_id=pump.id,
        inspection_id=inspection.id,
        baseline_version_id=active_version.id if active_version else None,
        anomaly_score=anomaly_score,
        audio_anomaly_score=audio_score,
        vibration_anomaly_score=vibration_score,
        category=category,
        modality_status=modality_status,
        confidence_level=confidence_level,
        fusion_method=fusion_method,
        baseline_sample_count=baseline.approved_sample_count if baseline else 0,
        model_version=MODEL_VERSION,
        recording_quality=quality_classification,
        reliability_indicator=reliability_indicator,
        explanation=explanation,
        feature_deviations=feature_deviations,
        recommended_action=recommended_action,
        is_repeated_deviation=is_repeated,
    )
    db.add(event)
    db.flush()

    # Update pump status if non-rejected & not under maintenance
    if pump.status != AssetStatus.UNDER_MAINTENANCE.value and quality_classification != "REJECTED":
        if category == "SIGNIFICANT_DEVIATION" or is_repeated:
            pump.status = AssetStatus.INSPECTION_REQUIRED.value
        elif category == "MILD_DEVIATION":
            pump.status = AssetStatus.MONITORING.value
        elif category == "NORMAL":
            pump.status = AssetStatus.STABLE.value

    # Compute community-impact priority
    repeat_count = (
        db.query(AnomalyEvent)
        .filter(
            AnomalyEvent.pump_id == pump.id,
            AnomalyEvent.category.in_(["MILD_DEVIATION", "SIGNIFICANT_DEVIATION"]),
        )
        .count()
    )
    days_since_maint = None
    if pump.last_maintenance_date:
        last_dt = pump.last_maintenance_date
        if last_dt.tzinfo is None:
            last_dt = last_dt.replace(tzinfo=timezone.utc)
        days_since_maint = (datetime.now(timezone.utc) - last_dt).days

    prio = compute_community_priority(
        latest_anomaly_score=anomaly_score,
        anomaly_category=category,
        is_repeated_deviation=is_repeated,
        households_dependent=pump.households_dependent,
        has_backup_storage=pump.has_backup_storage,
        storage_buffer_hours=pump.storage_buffer_hours,
        repeat_issue_count=repeat_count,
        has_assigned_technician=pump.assigned_technician_id is not None,
        days_since_last_maintenance=days_since_maint,
        weights=_get_priority_weights(db),
    )

    assessment = PriorityAssessment(
        pump_id=pump.id,
        anomaly_event_id=event.id,
        priority_score=prio.priority_score,
        priority_level=prio.priority_level,
        factor_breakdown=prio.factor_breakdown,
        weights_used=prio.weights_used,
        recommended_action=prio.recommended_action,
    )
    db.add(assessment)

    if category == "SIGNIFICANT_DEVIATION":
        db.add(
            Notification(
                title=f"Acoustic/Vibration Deviation Detected: {pump.pump_code}",
                message=f"{pump.name} ({pump.location}) recorded anomaly score {anomaly_score:.2f} ({modality_status}). Priority: {prio.priority_level}.",
                severity="ALERT",
                link_url=f"/assets/{pump.id}",
            )
        )

    return event


@router.get("/inspections", response_model=list[InspectionOut])
def list_inspections(
    pump_id: Optional[int] = Query(default=None),
    limit: int = Query(default=50, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Inspection).options(
        joinedload(Inspection.audio_recording).joinedload(AudioRecording.quality_report),
        joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
        joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.quality_report),
        joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.extracted_features),
        joinedload(Inspection.anomaly_event),
    )
    if pump_id is not None:
        q = q.filter(Inspection.pump_id == pump_id)
    return q.order_by(Inspection.recorded_at.desc()).limit(limit).all()


@router.post("/inspections", response_model=InspectionOut, status_code=status.HTTP_201_CREATED)
def create_inspection(
    payload: InspectionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pump = db.query(PumpAsset).filter(PumpAsset.id == payload.pump_id).first()
    if not pump:
        raise HTTPException(status_code=404, detail="Pump asset not found.")
    if payload.idempotency_key:
        existing = db.query(Inspection).filter(Inspection.idempotency_key == payload.idempotency_key).first()
        if existing:
            return existing

    insp = Inspection(
        **payload.model_dump(),
        technician_id=current_user.id,
    )
    db.add(insp)
    db.commit()
    db.refresh(insp)
    return insp


@router.get("/inspections/{inspection_id}", response_model=InspectionOut)
def get_inspection(
    inspection_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    insp = (
        db.query(Inspection)
        .options(
            joinedload(Inspection.audio_recording).joinedload(AudioRecording.quality_report),
            joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
            joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.quality_report),
            joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.extracted_features),
            joinedload(Inspection.anomaly_event),
        )
        .filter(Inspection.id == inspection_id)
        .first()
    )
    if not insp:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    return insp


@router.post("/audio/upload", response_model=InspectionOut, status_code=status.HTTP_201_CREATED)
async def upload_and_process_audio(
    file: UploadFile = File(...),
    pump_id: int = Form(...),
    operating_state: str = Form("RUNNING_NORMAL"),
    recording_distance_m: float = Form(1.0),
    recording_orientation: str = Form("Front casing"),
    device_info: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    idempotency_key: Optional[str] = Form(None),
    is_post_repair: bool = Form(False),
    work_order_id: Optional[int] = Form(None),
    vibration_data: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Duplicate upload prevention for offline sync
    if idempotency_key:
        existing = (
            db.query(Inspection)
            .options(
                joinedload(Inspection.audio_recording).joinedload(AudioRecording.quality_report),
                joinedload(Inspection.audio_recording).joinedload(AudioRecording.extracted_features),
                joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.quality_report),
                joinedload(Inspection.vibration_recording).joinedload(VibrationRecording.extracted_features),
                joinedload(Inspection.anomaly_event),
            )
            .filter(Inspection.idempotency_key == idempotency_key)
            .first()
        )
        if existing:
            return existing

    pump = db.query(PumpAsset).filter(PumpAsset.id == pump_id).first()
    if not pump:
        raise HTTPException(status_code=404, detail="Pump asset not found.")

    if work_order_id is not None:
        wo = db.query(WorkOrder).filter(WorkOrder.id == work_order_id).first()
        if not wo:
            raise HTTPException(status_code=404, detail="Work order not found.")

    filename = file.filename or "recording.wav"
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format '{ext}'. Allowed formats: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    raw_bytes = await file.read()
    max_bytes = settings.MAX_AUDIO_FILE_SIZE_MB * 1024 * 1024
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"Audio file exceeds maximum allowed size of {settings.MAX_AUDIO_FILE_SIZE_MB} MB.",
        )

    try:
        result = process_audio_file(raw_bytes, filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    storage = get_storage_provider()
    orig_key = storage.save_bytes(f"pump_{pump.id}/raw", filename, raw_bytes)
    proc_key = storage.save_bytes(
        f"pump_{pump.id}/processed",
        f"{Path(filename).stem}_processed.wav",
        result.processed_wav_bytes,
    )

    inspection = Inspection(
        idempotency_key=idempotency_key,
        pump_id=pump.id,
        technician_id=current_user.id,
        operating_state=operating_state,
        recording_distance_m=recording_distance_m,
        recording_orientation=recording_orientation,
        device_info=device_info,
        notes=notes,
        is_post_repair=is_post_repair,
        work_order_id=work_order_id,
    )
    db.add(inspection)
    db.flush()

    recording = AudioRecording(
        inspection_id=inspection.id,
        original_filename=filename,
        storage_key=orig_key,
        processed_storage_key=proc_key,
        mime_type=file.content_type,
        file_size_bytes=len(raw_bytes),
        duration_seconds=result.duration_seconds,
        sample_rate=result.processed_sample_rate,
        channels=1,
        waveform_summary=result.waveform_summary,
        spectrogram_summary=result.spectrogram_summary,
    )
    db.add(recording)
    db.flush()

    quality_report = RecordingQualityReport(
        audio_recording_id=recording.id,
        classification=result.quality_classification,
        duration_seconds=result.duration_seconds,
        rms_energy=result.rms_energy,
        peak_amplitude=result.peak_amplitude,
        clipping_ratio=result.clipping_ratio,
        silence_ratio=result.silence_ratio,
        estimated_snr_db=result.estimated_snr_db,
        noise_floor_rms=result.noise_floor_rms,
        messages=result.quality_messages,
    )
    db.add(quality_report)

    extracted = ExtractedFeature(
        audio_recording_id=recording.id,
        feature_vector=result.feature_vector,
        feature_names=result.feature_names,
        summary_stats=result.summary_stats,
        segment_count=result.segment_count,
    )
    db.add(extracted)
    db.flush()

    # Process Accelerometer Vibration data if supplied
    vib_result: Optional[VibrationProcessingResult] = None
    if vibration_data:
        try:
            samples = json.loads(vibration_data)
            if isinstance(samples, list) and len(samples) > 0:
                vib_result = process_vibration_samples(samples, device_model=device_info)
                vib_rec = VibrationRecording(
                    inspection_id=inspection.id,
                    device_model=device_info or "Smartphone Accelerometer",
                    sampling_rate_hz=vib_result.effective_sample_rate_hz,
                    duration_seconds=vib_result.duration_seconds,
                    sample_count=vib_result.sample_count,
                    raw_data_summary=vib_result.raw_data_summary,
                    fft_spectrum_summary=vib_result.fft_spectrum_summary,
                )
                db.add(vib_rec)
                db.flush()

                vib_qual = VibrationQualityReport(
                    vibration_recording_id=vib_rec.id,
                    classification=vib_result.quality.classification,
                    duration_seconds=vib_result.quality.duration_seconds,
                    sample_count=vib_result.quality.sample_count,
                    effective_sample_rate_hz=vib_result.quality.effective_sample_rate_hz,
                    sampling_jitter_ms=vib_result.quality.sampling_jitter_ms,
                    clipping_ratio=vib_result.quality.clipping_ratio,
                    zero_motion_detected=vib_result.quality.zero_motion_detected,
                    messages=vib_result.quality.messages,
                )
                db.add(vib_qual)

                vib_feat = ExtractedVibrationFeature(
                    vibration_recording_id=vib_rec.id,
                    feature_vector=vib_result.feature_vector,
                    feature_names=vib_result.feature_names,
                    summary_stats=vib_result.summary_stats,
                )
                db.add(vib_feat)
                db.flush()
        except Exception:
            # Fall back to audio-only if vibration payload parsing fails
            pass

    _run_screening_and_priority(
        db=db,
        pump=pump,
        inspection=inspection,
        recording=recording,
        quality_classification=result.quality_classification,
        feature_vector=result.feature_vector,
        feature_names=result.feature_names,
        vib_result=vib_result,
    )

    log_audit(
        db,
        current_user,
        "AUDIO_AND_VIBRATION_UPLOADED_AND_PROCESSED",
        "inspection",
        inspection.id,
        {
            "pump_id": pump.id,
            "audio_quality": result.quality_classification,
            "has_vibration": vib_result is not None,
        },
    )
    db.commit()
    return get_inspection(inspection.id, db, current_user)

    log_audit(
        db,
        current_user,
        "AUDIO_UPLOADED_AND_PROCESSED",
        "inspection",
        inspection.id,
        {"pump_id": pump.id, "quality": result.quality_classification},
    )
    db.commit()
    return get_inspection(inspection.id, db, current_user)


@router.get("/audio/{recording_id}", response_model=AudioRecordingOut)
def get_audio_metadata(
    recording_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = (
        db.query(AudioRecording)
        .options(joinedload(AudioRecording.quality_report), joinedload(AudioRecording.extracted_features))
        .filter(AudioRecording.id == recording_id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Audio recording not found.")
    return rec


@router.get("/audio/{recording_id}/file")
def stream_audio_file(
    recording_id: int,
    variant: str = Query(default="processed", pattern="^(original|processed)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = db.query(AudioRecording).filter(AudioRecording.id == recording_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Audio recording not found.")
    storage = get_storage_provider()
    key = rec.processed_storage_key if (variant == "processed" and rec.processed_storage_key) else rec.storage_key
    path = storage.get_path(key)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found on storage.")
    return FileResponse(path, media_type="audio/wav" if variant == "processed" else (rec.mime_type or "application/octet-stream"))


@router.get("/audio/{recording_id}/features", response_model=ExtractedFeatureOut)
def get_audio_features(
    recording_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    feat = db.query(ExtractedFeature).filter(ExtractedFeature.audio_recording_id == recording_id).first()
    if not feat:
        raise HTTPException(status_code=404, detail="Extracted features not found.")
    return feat


@router.post("/audio/analyze", response_model=AnomalyEventOut)
def reanalyze_recording(
    recording_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rec = (
        db.query(AudioRecording)
        .options(
            joinedload(AudioRecording.inspection).joinedload(Inspection.pump),
            joinedload(AudioRecording.quality_report),
            joinedload(AudioRecording.extracted_features),
        )
        .filter(AudioRecording.id == recording_id)
        .first()
    )
    if not rec or not rec.extracted_features or not rec.quality_report:
        raise HTTPException(status_code=404, detail="Processed audio recording not found.")

    existing = db.query(AnomalyEvent).filter(AnomalyEvent.inspection_id == rec.inspection_id).first()
    if existing:
        db.delete(existing)
        db.flush()

    event = _run_screening_and_priority(
        db=db,
        pump=rec.inspection.pump,
        inspection=rec.inspection,
        recording=rec,
        quality_classification=rec.quality_report.classification,
        feature_vector=rec.extracted_features.feature_vector,
        feature_names=rec.extracted_features.feature_names,
    )
    db.commit()
    db.refresh(event)
    return event
