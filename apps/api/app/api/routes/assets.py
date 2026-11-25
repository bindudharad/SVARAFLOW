from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, log_audit, require_roles
from app.core.config import get_settings
from app.database.session import get_db
from app.ml.anomaly import train_pump_baseline_model
from app.models import (
    AcousticBaseline,
    AnomalyEvent,
    AudioRecording,
    BaselineStatus,
    BaselineVersion,
    Inspection,
    PumpAsset,
    User,
    UserRole,
)
from app.schemas.schemas import (
    AcousticBaselineOut,
    AnomalyEventOut,
    BaselineApproveRequest,
    PumpAssetCreate,
    PumpAssetOut,
    PumpAssetUpdate,
)

router = APIRouter(tags=["Pump Assets & Baselines"])
settings = get_settings()


@router.get("/assets", response_model=list[PumpAssetOut])
def list_assets(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(PumpAsset)
    if current_user.role == UserRole.FIELD_TECHNICIAN.value:
        # Field technicians see assigned pumps (or all if unassigned filter not restrictive, let's show assigned + unassigned for field flexibility or assigned first)
        q = q.filter(
            (PumpAsset.assigned_technician_id == current_user.id) | (PumpAsset.assigned_technician_id.is_(None))
        )
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(
            (PumpAsset.pump_code.ilike(term))
            | (PumpAsset.name.ilike(term))
            | (PumpAsset.location.ilike(term))
        )
    if status_filter:
        q = q.filter(PumpAsset.status == status_filter)
    return q.order_by(PumpAsset.pump_code.asc()).all()


@router.post("/assets", response_model=PumpAssetOut, status_code=status.HTTP_201_CREATED)
def create_asset(
    payload: PumpAssetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.SYSTEM_OPERATOR, UserRole.MAINTENANCE_LEAD)),
):
    if db.query(PumpAsset).filter(PumpAsset.pump_code == payload.pump_code).first():
        raise HTTPException(status_code=400, detail=f"Pump ID '{payload.pump_code}' already exists.")

    asset = PumpAsset(**payload.model_dump())
    db.add(asset)
    db.flush()

    baseline = AcousticBaseline(
        pump_id=asset.id,
        status=BaselineStatus.NOT_CREATED.value,
        approved_sample_count=0,
        min_samples_required=settings.PROVISIONAL_BASELINE_MIN_SAMPLES,
    )
    db.add(baseline)
    log_audit(db, current_user, "ASSET_CREATED", "pump_asset", asset.id, {"pump_code": asset.pump_code})
    db.commit()
    db.refresh(asset)
    return asset


@router.get("/assets/{asset_id}", response_model=PumpAssetOut)
def get_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    asset = db.query(PumpAsset).filter(PumpAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Pump asset not found.")
    return asset


@router.put("/assets/{asset_id}", response_model=PumpAssetOut)
def update_asset(
    asset_id: int,
    payload: PumpAssetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.SYSTEM_OPERATOR, UserRole.MAINTENANCE_LEAD)),
):
    asset = db.query(PumpAsset).filter(PumpAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Pump asset not found.")

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(asset, field, val)
    log_audit(db, current_user, "ASSET_UPDATED", "pump_asset", asset.id, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(asset)
    return asset


@router.delete("/assets/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR)),
):
    asset = db.query(PumpAsset).filter(PumpAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Pump asset not found.")
    log_audit(db, current_user, "ASSET_DELETED", "pump_asset", asset.id, {"pump_code": asset.pump_code})
    db.delete(asset)
    db.commit()


@router.get("/assets/{asset_id}/baseline", response_model=AcousticBaselineOut)
def get_asset_baseline(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    asset = db.query(PumpAsset).filter(PumpAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Pump asset not found.")
    baseline = (
        db.query(AcousticBaseline)
        .options(joinedload(AcousticBaseline.versions))
        .filter(AcousticBaseline.pump_id == asset_id)
        .first()
    )
    if not baseline:
        baseline = AcousticBaseline(
            pump_id=asset_id,
            status=BaselineStatus.NOT_CREATED.value,
            approved_sample_count=0,
            min_samples_required=settings.PROVISIONAL_BASELINE_MIN_SAMPLES,
        )
        db.add(baseline)
        db.commit()
        db.refresh(baseline)
    return baseline


@router.post("/assets/{asset_id}/baseline", response_model=AcousticBaselineOut)
def request_recalibration(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.MAINTENANCE_LEAD)),
):
    baseline = db.query(AcousticBaseline).filter(AcousticBaseline.pump_id == asset_id).first()
    if not baseline:
        raise HTTPException(status_code=404, detail="Baseline record not found.")
    baseline.status = BaselineStatus.NEEDS_RECALIBRATION.value
    log_audit(db, current_user, "BASELINE_MARKED_RECALIBRATION", "acoustic_baseline", baseline.id)
    db.commit()
    db.refresh(baseline)
    return baseline


@router.post("/assets/{asset_id}/baseline/approve", response_model=AcousticBaselineOut)
def approve_baseline_samples(
    asset_id: int,
    payload: BaselineApproveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMINISTRATOR, UserRole.MAINTENANCE_LEAD, UserRole.SYSTEM_OPERATOR)),
):
    asset = db.query(PumpAsset).filter(PumpAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Pump asset not found.")

    baseline = db.query(AcousticBaseline).filter(AcousticBaseline.pump_id == asset_id).first()
    if not baseline:
        baseline = AcousticBaseline(
            pump_id=asset_id,
            status=BaselineStatus.BUILDING.value,
            min_samples_required=payload.min_samples_required or settings.PROVISIONAL_BASELINE_MIN_SAMPLES,
        )
        db.add(baseline)
        db.flush()

    if payload.min_samples_required is not None:
        baseline.min_samples_required = payload.min_samples_required

    recordings = (
        db.query(AudioRecording)
        .join(Inspection, AudioRecording.inspection_id == Inspection.id)
        .options(joinedload(AudioRecording.quality_report), joinedload(AudioRecording.extracted_features))
        .filter(Inspection.pump_id == asset_id, AudioRecording.id.in_(payload.recording_ids))
        .all()
    )
    if not recordings:
        raise HTTPException(status_code=400, detail="No valid recordings found for this pump.")

    for rec in recordings:
        if rec.quality_report and rec.quality_report.classification == "REJECTED":
            raise HTTPException(
                status_code=400,
                detail=f"Recording #{rec.id} was REJECTED for poor audio quality and cannot be used in a baseline.",
            )
        if not rec.extracted_features:
            raise HTTPException(status_code=400, detail=f"Recording #{rec.id} has no extracted features.")
        rec.is_approved_for_baseline = True

    db.flush()

    approved_recs = (
        db.query(AudioRecording)
        .join(Inspection, AudioRecording.inspection_id == Inspection.id)
        .options(joinedload(AudioRecording.extracted_features))
        .filter(Inspection.pump_id == asset_id, AudioRecording.is_approved_for_baseline.is_(True))
        .all()
    )

    baseline.approved_sample_count = len(approved_recs)

    if len(approved_recs) >= baseline.min_samples_required:
        vectors = [r.extracted_features.feature_vector for r in approved_recs if r.extracted_features]
        next_ver = (
            db.query(BaselineVersion).filter(BaselineVersion.baseline_id == baseline.id).count() + 1
        )
        for v in db.query(BaselineVersion).filter(BaselineVersion.baseline_id == baseline.id, BaselineVersion.is_active.is_(True)).all():
            v.is_active = False

        artifact_path = settings.storage_root / "models" / f"pump_{asset.id}_v{next_ver}.pkl"
        feature_mean, feature_std, saved_path = train_pump_baseline_model(vectors, Path(artifact_path))

        # Check for matching vibration features from approved recordings
        vib_vectors = []
        for r in approved_recs:
            if r.inspection and r.inspection.vibration_recording and r.inspection.vibration_recording.extracted_features:
                vib_vectors.append(r.inspection.vibration_recording.extracted_features.feature_vector)
        
        vib_mean = None
        vib_std = None
        if len(vib_vectors) >= 2:
            import numpy as np
            v_arr = np.array(vib_vectors, dtype=np.float64)
            vib_mean = [round(float(m), 5) for m in np.mean(v_arr, axis=0)]
            vib_std = [round(float(s), 5) for s in np.std(v_arr, axis=0)]

        version = BaselineVersion(
            baseline_id=baseline.id,
            version_number=next_ver,
            sample_recording_ids=[r.id for r in approved_recs],
            feature_mean=feature_mean,
            feature_std=feature_std,
            vibration_feature_mean=vib_mean,
            vibration_feature_std=vib_std,
            device_model=approved_recs[0].inspection.device_info if approved_recs[0].inspection else "Smartphone Hybrid Sensor",
            model_artifact_path=saved_path,
            approved_by_id=current_user.id,
            approval_notes=payload.approval_notes or "Technician/Lead approved baseline samples.",
            is_active=True,
        )
        db.add(version)
        db.flush()
        baseline.active_version_id = version.id
        baseline.status = BaselineStatus.ACTIVE.value
    else:
        baseline.status = BaselineStatus.BUILDING.value

    log_audit(
        db,
        current_user,
        "BASELINE_APPROVED",
        "acoustic_baseline",
        baseline.id,
        {"approved_count": baseline.approved_sample_count, "status": baseline.status},
    )
    db.commit()
    return get_asset_baseline(asset_id, db, current_user)


@router.get("/assets/{asset_id}/anomalies", response_model=list[AnomalyEventOut])
def get_asset_anomalies(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(AnomalyEvent)
        .filter(AnomalyEvent.pump_id == asset_id)
        .order_by(AnomalyEvent.created_at.asc())
        .all()
    )
