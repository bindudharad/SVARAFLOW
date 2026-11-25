"""
SVARAFLOW Demonstration Seed Script
Team FOXGLITCH | Prasunex Innovathon 2026

Creates:
- 4 development/demo user accounts across all RBAC roles
- 3 clearly labelled illustrative pump assets (P-014, P-022, P-031)
- Synthetic test/demo WAV recordings processed through the real Librosa + Isolation Forest pipeline
"""

from datetime import datetime, timedelta, timezone
import io
from pathlib import Path
import sys

import numpy as np
import soundfile as sf

ROOT_DIR = Path(__file__).resolve().parents[1]
API_DIR = ROOT_DIR / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from app.audio.pipeline import process_audio_file
from app.vibration.pipeline import process_vibration_samples
from app.ml.hybrid import evaluate_hybrid_anomaly
from app.core.config import get_settings
from app.core.security import get_password_hash
from app.database.session import Base, SessionLocal, engine
from app.ml.anomaly import MODEL_VERSION, evaluate_recording_against_baseline, train_pump_baseline_model
from app.models import (
    AcousticBaseline,
    AnomalyEvent,
    ApplicationSetting,
    AssetStatus,
    AudioRecording,
    BaselineStatus,
    BaselineVersion,
    ExtractedFeature,
    ExtractedVibrationFeature,
    Inspection,
    PriorityAssessment,
    PumpAsset,
    RecordingQualityReport,
    Role,
    User,
    UserRole,
    VibrationQualityReport,
    VibrationRecording,
)
from app.priority.engine import DEFAULT_PRIORITY_WEIGHTS, compute_community_priority
from app.services.storage import get_storage_provider

settings = get_settings()


def generate_synthetic_pump_wav(base_freq: float, harmonic_amp: float, noise_amp: float, duration_sec: float = 6.0, sr: int = 22050) -> bytes:
    """Generate a synthetic acoustic signal for demonstration only (not a real field pump)."""
    t = np.linspace(0, duration_sec, int(sr * duration_sec), endpoint=False)
    rng = np.random.default_rng(int(base_freq * 100 + harmonic_amp * 1000))
    signal = (
        0.35 * np.sin(2 * np.pi * base_freq * t)
        + harmonic_amp * np.sin(2 * np.pi * (base_freq * 2.5) * t)
        + (harmonic_amp * 0.6) * np.sin(2 * np.pi * (base_freq * 4.2) * t)
        + noise_amp * rng.normal(0, 1, size=len(t))
    ).astype(np.float32)
    buf = io.BytesIO()
    sf.write(buf, signal, sr, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def generate_synthetic_vibration_samples(
    dominant_freq: float,
    vibration_amplitude: float,
    noise_level: float = 0.04,
    duration_sec: float = 6.0,
    fs: float = 60.0,
) -> list[dict]:
    """Generate synthetic 3-axis smartphone accelerometer samples (casing vibration)."""
    n_samples = int(duration_sec * fs)
    t_sec = np.linspace(0, duration_sec, n_samples, endpoint=False)
    rng = np.random.default_rng(int(dominant_freq * 50 + vibration_amplitude * 1000))
    # Static gravity (~9.81 m/s^2 on Z-axis with slight tilt)
    gravity_x = 0.42
    gravity_y = 0.28
    gravity_z = 9.78
    # Dynamic mechanical casing vibrations
    vib_x = vibration_amplitude * 0.7 * np.sin(2 * np.pi * dominant_freq * t_sec) + noise_level * rng.normal(0, 1, n_samples)
    vib_y = vibration_amplitude * 0.5 * np.cos(2 * np.pi * dominant_freq * t_sec) + noise_level * rng.normal(0, 1, n_samples)
    vib_z = vibration_amplitude * 1.0 * np.sin(2 * np.pi * (dominant_freq * 1.5) * t_sec) + noise_level * rng.normal(0, 1, n_samples)
    samples = []
    start_ms = 1000.0
    for i in range(n_samples):
        samples.append({
            "t": round(start_ms + (t_sec[i] * 1000.0), 1),
            "x": round(float(gravity_x + vib_x[i]), 3),
            "y": round(float(gravity_y + vib_y[i]), 3),
            "z": round(float(gravity_z + vib_z[i]), 3),
        })
    return samples


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    storage = get_storage_provider()

    try:
        # 1. Roles & Demo Users
        role_defs = [
            (UserRole.FIELD_TECHNICIAN.value, "Field capture, inspection findings, repair logs"),
            (UserRole.SYSTEM_OPERATOR.value, "Fleet monitoring, priority queue, work-order creation"),
            (UserRole.MAINTENANCE_LEAD.value, "Technician assignment, baseline & repair review"),
            (UserRole.ADMINISTRATOR.value, "System configuration, users, audit logs"),
        ]
        roles_map = {}
        for rname, rdesc in role_defs:
            r = db.query(Role).filter(Role.name == rname).first()
            if not r:
                r = Role(name=rname, description=rdesc, permissions={})
                db.add(r)
                db.flush()
            roles_map[rname] = r

        demo_users = [
            ("tech@svaraflow.demo", "Aarav Patel (Demo Tech)", UserRole.FIELD_TECHNICIAN.value),
            ("operator@svaraflow.demo", "Meera Nair (Demo Operator)", UserRole.SYSTEM_OPERATOR.value),
            ("lead@svaraflow.demo", "Vikram Rao (Demo Lead)", UserRole.MAINTENANCE_LEAD.value),
            ("admin@svaraflow.demo", "Admin User (Demo)", UserRole.ADMINISTRATOR.value),
        ]
        users_map = {}
        for email, name, rname in demo_users:
            u = db.query(User).filter(User.email == email).first()
            if not u:
                u = User(
                    email=email,
                    full_name=name,
                    hashed_password=get_password_hash("DemoUser123!"),
                    role=rname,
                    role_id=roles_map[rname].id,
                )
                db.add(u)
                db.flush()
            users_map[rname] = u

        # Default settings
        if not db.query(ApplicationSetting).filter(ApplicationSetting.key == "priority_weights").first():
            db.add(
                ApplicationSetting(
                    key="priority_weights",
                    value=DEFAULT_PRIORITY_WEIGHTS,
                    description="Provisional community-impact priority weights",
                )
            )

        # 2. Illustrative Demo Pumps
        if db.query(PumpAsset).filter(PumpAsset.pump_code == "P-014").first():
            print("Demo data already seeded. Skipping duplicate creation.")
            db.commit()
            return

        tech_user = users_map[UserRole.FIELD_TECHNICIAN.value]
        lead_user = users_map[UserRole.MAINTENANCE_LEAD.value]

        pumps_spec = [
            {
                "pump_code": "P-014",
                "name": "North Hamlet Borewell Booster (Demo)",
                "location": "Ward 2 — North Hamlet",
                "pump_type": "Submersible Centrifugal 5HP",
                "households_dependent": 380,
                "has_backup_storage": False,
                "storage_buffer_hours": 0.0,
                "status": AssetStatus.INSPECTION_REQUIRED.value,
                "description": "Illustrative demonstration pump with high dependency and no backup tank.",
                "baseline_freq": 110.0,
                "recent_profiles": [(110.0, 0.08, 0.02), (112.0, 0.14, 0.03), (128.0, 0.28, 0.06), (138.0, 0.36, 0.08)],
            },
            {
                "pump_code": "P-022",
                "name": "East Reservoir Transfer Pump (Demo)",
                "location": "Sector 5 — East Overhead Tank",
                "pump_type": "Horizontal Centrifugal 7.5HP",
                "households_dependent": 160,
                "has_backup_storage": True,
                "storage_buffer_hours": 8.0,
                "status": AssetStatus.MONITORING.value,
                "description": "Illustrative demonstration pump with medium dependency and 8h buffer.",
                "baseline_freq": 95.0,
                "recent_profiles": [(95.0, 0.07, 0.02), (98.0, 0.12, 0.03)],
            },
            {
                "pump_code": "P-031",
                "name": "School Road Community Pump (Demo)",
                "location": "Ward 7 — School Road",
                "pump_type": "Vertical Turbine 3HP",
                "households_dependent": 95,
                "has_backup_storage": True,
                "storage_buffer_hours": 12.0,
                "status": AssetStatus.STABLE.value,
                "description": "Illustrative demonstration pump with stable historical acoustics.",
                "baseline_freq": 120.0,
                "recent_profiles": [(120.0, 0.06, 0.02), (120.5, 0.06, 0.02)],
            },
        ]

        now = datetime.now(timezone.utc)

        for spec in pumps_spec:
            pump = PumpAsset(
                pump_code=spec["pump_code"],
                name=spec["name"],
                location=spec["location"],
                pump_type=spec["pump_type"],
                households_dependent=spec["households_dependent"],
                has_backup_storage=spec["has_backup_storage"],
                storage_buffer_hours=spec["storage_buffer_hours"],
                assigned_technician_id=tech_user.id,
                status=spec["status"],
                description=spec["description"],
                is_demo_data=True,
            )
            db.add(pump)
            db.flush()

            baseline = AcousticBaseline(
                pump_id=pump.id,
                status=BaselineStatus.BUILDING.value,
                approved_sample_count=0,
                min_samples_required=5,
            )
            db.add(baseline)
            db.flush()

            # Create 5 synthetic baseline samples (Audio + Vibration)
            baseline_vectors = []
            vib_baseline_vectors = []
            approved_ids = []
            for idx in range(5):
                wav_bytes = generate_synthetic_pump_wav(
                    base_freq=spec["baseline_freq"] + (idx - 2) * 0.4,
                    harmonic_amp=0.06 + idx * 0.003,
                    noise_amp=0.02,
                )
                res = process_audio_file(wav_bytes, f"{pump.pump_code}_demo_base_{idx+1}.wav")
                
                # Synthetic casing accelerometer samples (normal stable running)
                vib_samples = generate_synthetic_vibration_samples(
                    dominant_freq=24.5 + (idx * 0.2),
                    vibration_amplitude=0.18 + (idx * 0.01),
                    noise_level=0.03,
                )
                vib_res = process_vibration_samples(vib_samples, device_model="Smartphone Accelerometer (Demo Calibrated)")

                rec_time = now - timedelta(days=20 - idx)
                insp = Inspection(
                    pump_id=pump.id,
                    technician_id=tech_user.id,
                    recorded_at=rec_time,
                    operating_state="RUNNING_NORMAL",
                    recording_distance_m=1.0,
                    recording_orientation="Front casing",
                    device_info="Smartphone Accelerometer + Casing Contact",
                    notes="Synthetic demonstration baseline recording",
                    is_demo_data=True,
                )
                db.add(insp)
                db.flush()

                orig_key = storage.save_bytes(f"pump_{pump.id}/raw", f"demo_base_{idx+1}.wav", wav_bytes)
                proc_key = storage.save_bytes(f"pump_{pump.id}/processed", f"demo_base_{idx+1}_proc.wav", res.processed_wav_bytes)
                rec = AudioRecording(
                    inspection_id=insp.id,
                    original_filename=f"demo_base_{idx+1}.wav",
                    storage_key=orig_key,
                    processed_storage_key=proc_key,
                    mime_type="audio/wav",
                    file_size_bytes=len(wav_bytes),
                    duration_seconds=res.duration_seconds,
                    sample_rate=res.processed_sample_rate,
                    is_approved_for_baseline=True,
                    is_synthetic_demo=True,
                    waveform_summary=res.waveform_summary,
                    spectrogram_summary=res.spectrogram_summary,
                )
                db.add(rec)
                db.flush()

                db.add(
                    RecordingQualityReport(
                        audio_recording_id=rec.id,
                        classification=res.quality_classification,
                        duration_seconds=res.duration_seconds,
                        rms_energy=res.rms_energy,
                        peak_amplitude=res.peak_amplitude,
                        clipping_ratio=res.clipping_ratio,
                        silence_ratio=res.silence_ratio,
                        estimated_snr_db=res.estimated_snr_db,
                        noise_floor_rms=res.noise_floor_rms,
                        messages=res.quality_messages,
                    )
                )
                db.add(
                    ExtractedFeature(
                        audio_recording_id=rec.id,
                        feature_vector=res.feature_vector,
                        feature_names=res.feature_names,
                        summary_stats=res.summary_stats,
                        segment_count=res.segment_count,
                    )
                )

                # Persist Vibration Recording
                vib_rec = VibrationRecording(
                    inspection_id=insp.id,
                    device_model="Smartphone Accelerometer (Demo Calibrated)",
                    sampling_rate_hz=vib_res.effective_sample_rate_hz,
                    duration_seconds=vib_res.duration_seconds,
                    sample_count=vib_res.sample_count,
                    raw_data_summary=vib_res.raw_data_summary,
                    fft_spectrum_summary=vib_res.fft_spectrum_summary,
                    is_approved_for_baseline=True,
                    is_synthetic_demo=True,
                )
                db.add(vib_rec)
                db.flush()

                db.add(
                    VibrationQualityReport(
                        vibration_recording_id=vib_rec.id,
                        classification=vib_res.quality.classification,
                        duration_seconds=vib_res.quality.duration_seconds,
                        sample_count=vib_res.quality.sample_count,
                        effective_sample_rate_hz=vib_res.quality.effective_sample_rate_hz,
                        sampling_jitter_ms=vib_res.quality.sampling_jitter_ms,
                        clipping_ratio=vib_res.quality.clipping_ratio,
                        zero_motion_detected=vib_res.quality.zero_motion_detected,
                        messages=vib_res.quality.messages,
                    )
                )
                db.add(
                    ExtractedVibrationFeature(
                        vibration_recording_id=vib_rec.id,
                        feature_vector=vib_res.feature_vector,
                        feature_names=vib_res.feature_names,
                        summary_stats=vib_res.summary_stats,
                    )
                )

                baseline_vectors.append(res.feature_vector)
                vib_baseline_vectors.append(vib_res.feature_vector)
                approved_ids.append(rec.id)

            artifact_path = settings.storage_root / "models" / f"pump_{pump.id}_v1.pkl"
            f_mean, f_std, saved_path = train_pump_baseline_model(baseline_vectors, artifact_path)
            v_mean = np.mean(vib_baseline_vectors, axis=0).tolist()
            v_std = (np.std(vib_baseline_vectors, axis=0) + 1e-4).tolist()

            b_ver = BaselineVersion(
                baseline_id=baseline.id,
                version_number=1,
                sample_recording_ids=approved_ids,
                feature_mean=f_mean,
                feature_std=f_std,
                vibration_feature_mean=v_mean,
                vibration_feature_std=v_std,
                device_model="Smartphone Accelerometer (Demo Calibrated)",
                model_artifact_path=saved_path,
                approved_by_id=lead_user.id,
                approval_notes="Synthetic demonstration baseline v1 (Audio + Vibration)",
                is_active=True,
            )
            db.add(b_ver)
            db.flush()
            baseline.active_version_id = b_ver.id
            baseline.approved_sample_count = 5
            baseline.status = BaselineStatus.ACTIVE.value

            # Create recent monitoring recordings
            recent_scores = []
            for r_idx, (freq, harm, noise) in enumerate(spec["recent_profiles"]):
                wav_bytes = generate_synthetic_pump_wav(base_freq=freq, harmonic_amp=harm, noise_amp=noise)
                res = process_audio_file(wav_bytes, f"{pump.pump_code}_demo_obs_{r_idx+1}.wav")
                
                # Vibration characteristics proportional to distress
                vib_amp = 0.20 + (harm * 2.8)
                vib_freq = 24.5 + (r_idx * 1.5)
                vib_samples = generate_synthetic_vibration_samples(
                    dominant_freq=vib_freq,
                    vibration_amplitude=vib_amp,
                    noise_level=0.04 + (noise * 0.5),
                )
                vib_res = process_vibration_samples(vib_samples, device_model="Smartphone Accelerometer")

                rec_time = now - timedelta(days=len(spec["recent_profiles"]) - r_idx)

                insp = Inspection(
                    pump_id=pump.id,
                    technician_id=tech_user.id,
                    recorded_at=rec_time,
                    operating_state="RUNNING_NORMAL",
                    recording_distance_m=1.0,
                    recording_orientation="Front casing",
                    device_info="Smartphone Accelerometer + Casing Contact",
                    notes="Synthetic demonstration monitoring recording",
                    is_demo_data=True,
                )
                db.add(insp)
                db.flush()

                orig_key = storage.save_bytes(f"pump_{pump.id}/raw", f"demo_obs_{r_idx+1}.wav", wav_bytes)
                proc_key = storage.save_bytes(f"pump_{pump.id}/processed", f"demo_obs_{r_idx+1}_proc.wav", res.processed_wav_bytes)
                rec = AudioRecording(
                    inspection_id=insp.id,
                    original_filename=f"demo_obs_{r_idx+1}.wav",
                    storage_key=orig_key,
                    processed_storage_key=proc_key,
                    mime_type="audio/wav",
                    file_size_bytes=len(wav_bytes),
                    duration_seconds=res.duration_seconds,
                    sample_rate=res.processed_sample_rate,
                    is_approved_for_baseline=False,
                    is_synthetic_demo=True,
                    waveform_summary=res.waveform_summary,
                    spectrogram_summary=res.spectrogram_summary,
                )
                db.add(rec)
                db.flush()

                db.add(
                    RecordingQualityReport(
                        audio_recording_id=rec.id,
                        classification=res.quality_classification,
                        duration_seconds=res.duration_seconds,
                        rms_energy=res.rms_energy,
                        peak_amplitude=res.peak_amplitude,
                        clipping_ratio=res.clipping_ratio,
                        silence_ratio=res.silence_ratio,
                        estimated_snr_db=res.estimated_snr_db,
                        noise_floor_rms=res.noise_floor_rms,
                        messages=res.quality_messages,
                    )
                )
                db.add(
                    ExtractedFeature(
                        audio_recording_id=rec.id,
                        feature_vector=res.feature_vector,
                        feature_names=res.feature_names,
                        summary_stats=res.summary_stats,
                        segment_count=res.segment_count,
                    )
                )

                # Persist Vibration Monitoring Record
                vib_rec = VibrationRecording(
                    inspection_id=insp.id,
                    device_model="Smartphone Accelerometer",
                    sampling_rate_hz=vib_res.effective_sample_rate_hz,
                    duration_seconds=vib_res.duration_seconds,
                    sample_count=vib_res.sample_count,
                    raw_data_summary=vib_res.raw_data_summary,
                    fft_spectrum_summary=vib_res.fft_spectrum_summary,
                    is_approved_for_baseline=False,
                    is_synthetic_demo=True,
                )
                db.add(vib_rec)
                db.flush()

                db.add(
                    VibrationQualityReport(
                        vibration_recording_id=vib_rec.id,
                        classification=vib_res.quality.classification,
                        duration_seconds=vib_res.quality.duration_seconds,
                        sample_count=vib_res.quality.sample_count,
                        effective_sample_rate_hz=vib_res.quality.effective_sample_rate_hz,
                        sampling_jitter_ms=vib_res.quality.sampling_jitter_ms,
                        clipping_ratio=vib_res.quality.clipping_ratio,
                        zero_motion_detected=vib_res.quality.zero_motion_detected,
                        messages=vib_res.quality.messages,
                    )
                )
                db.add(
                    ExtractedVibrationFeature(
                        vibration_recording_id=vib_rec.id,
                        feature_vector=vib_res.feature_vector,
                        feature_names=vib_res.feature_names,
                        summary_stats=vib_res.summary_stats,
                    )
                )

                hybrid_res = evaluate_hybrid_anomaly(
                    audio_quality=res.quality_classification,
                    vibration_quality=vib_res.quality.classification,
                    audio_features=res.feature_vector,
                    vibration_features=vib_res.feature_vector,
                    audio_feature_names=res.feature_names,
                    vibration_feature_names=vib_res.feature_names,
                    baseline_audio_mean=f_mean,
                    baseline_audio_std=f_std,
                    baseline_vibration_mean=v_mean,
                    baseline_vibration_std=v_std,
                    is_baseline_ready=True,
                    approved_sample_count=5,
                    min_samples_required=5,
                )

                anomaly_score = hybrid_res.combined_score
                if anomaly_score is not None:
                    recent_scores.append(anomaly_score)

                if hybrid_res.status == "HIGH_RISK_ANOMALY":
                    category = "SIGNIFICANT_DEVIATION"
                    action = "Priority physical inspection required"
                elif hybrid_res.status == "SUSPICIOUS":
                    category = "MILD_DEVIATION"
                    action = "Close acoustic & vibration monitoring"
                else:
                    category = "NORMAL"
                    action = "Standard routine inspection cycle"

                is_repeated = len(recent_scores) >= 2 and all(s > 0.6 for s in recent_scores[-2:])

                ev = AnomalyEvent(
                    pump_id=pump.id,
                    inspection_id=insp.id,
                    baseline_version_id=b_ver.id,
                    anomaly_score=anomaly_score,
                    audio_anomaly_score=hybrid_res.audio_score,
                    vibration_anomaly_score=hybrid_res.vibration_score,
                    category=category,
                    modality_status=hybrid_res.modality_status,
                    confidence_level=hybrid_res.confidence_level,
                    fusion_method="weighted_sensor_fusion",
                    baseline_sample_count=5,
                    model_version="hybrid-fusion-v1",
                    recording_quality=res.quality_classification,
                    reliability_indicator=f"Confidence: {hybrid_res.confidence_level} ({hybrid_res.modality_status})",
                    explanation=" ".join(hybrid_res.screening_notes),
                    feature_deviations={item["feature"]: item for item in hybrid_res.primary_contributors},
                    recommended_action=action,
                    is_repeated_deviation=is_repeated,
                    is_demo_data=True,
                    created_at=rec_time,
                )
                db.add(ev)
                db.flush()

                prio = compute_community_priority(
                    latest_anomaly_score=anomaly_score,
                    anomaly_category=category,
                    is_repeated_deviation=is_repeated,
                    households_dependent=pump.households_dependent,
                    has_backup_storage=pump.has_backup_storage,
                    storage_buffer_hours=pump.storage_buffer_hours,
                    repeat_issue_count=sum(1 for s in recent_scores if s >= 0.48),
                    has_assigned_technician=True,
                    days_since_last_maintenance=None,
                )
                db.add(
                    PriorityAssessment(
                        pump_id=pump.id,
                        anomaly_event_id=ev.id,
                        priority_score=prio.priority_score,
                        priority_level=prio.priority_level,
                        factor_breakdown=prio.factor_breakdown,
                        weights_used=prio.weights_used,
                        recommended_action=prio.recommended_action,
                        is_demo_data=True,
                        created_at=rec_time,
                    )
                )

        db.commit()
        print("Successfully seeded SVARAFLOW demo users, illustrative pumps (P-014, P-022, P-031), and synthetic audio.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
