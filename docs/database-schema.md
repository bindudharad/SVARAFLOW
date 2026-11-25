# SVARAFLOW Database Schema

PostgreSQL relational schema managed via SQLAlchemy 2.0 and Alembic (`apps/api/app/models/models.py`).

## Tables (17)
- `roles` & `users`: RBAC roles (`FIELD_TECHNICIAN`, `SYSTEM_OPERATOR`, `MAINTENANCE_LEAD`, `ADMINISTRATOR`) and user credentials.
- `pump_assets`: Pump registry (`pump_code`, location, GPS, households dependent, backup storage, buffer hours, status, `is_demo_data`).
- `inspections`: Inspection metadata, operating state, capture distance/orientation, `idempotency_key` for offline sync.
- `audio_recordings`: File references (`storage_key`, `processed_storage_key`), duration, sample rate, downsampled waveform & spectrogram JSON.
- `recording_quality_reports`: `ACCEPTABLE` / `WARNING` / `REJECTED`, RMS, peak, clipping, silence, SNR, actionable messages.
- `extracted_features`: 38-dimensional feature vector, feature names, summary statistics.
- `acoustic_baselines` & `baseline_versions`: Per-pump baseline status (`NOT CREATED`, `BUILDING`, `ACTIVE`, `NEEDS RECALIBRATION`) and versioned model artifacts.
- `anomaly_events`: Anomaly score, category, reliability indicator, feature deviations, recommended action.
- `priority_assessments`: Priority score (0–100), level, factor breakdown, weights used.
- `work_orders`, `maintenance_records`, `technician_verifications`: Full maintenance lifecycle and before/after verification.
- `notifications`, `audit_logs`, `application_settings`: Operational alerts, audit trail, and configurable weights/thresholds.
