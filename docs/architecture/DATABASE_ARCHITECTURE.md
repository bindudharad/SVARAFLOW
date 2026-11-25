# Database Architecture & Storage Specification — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/models/models.py`, `session.py`  

---

## 1. Relational Database Overview

SVARAFLOW uses SQLAlchemy 2.0 ORM with declarative mappings supporting both enterprise **PostgreSQL 16** (production) and zero-dependency **SQLite** (local development & testing).

### Database Engine Configuration (`apps/api/app/database/session.py`)
```python
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    connect_args=connect_args,
)
```

---

## 2. Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o{ PumpAsset : "assigned_to"
    User ||--o{ Inspection : "conducted_by"
    User ||--o{ WorkOrder : "created_by / assigned_to"
    User ||--o{ BaselineVersion : "approved_by"
    
    PumpAsset ||--o{ Inspection : "has_history"
    PumpAsset ||--|| AcousticBaseline : "calibrated_with"
    PumpAsset ||--o{ AnomalyEvent : "experienced"
    PumpAsset ||--o{ PriorityAssessment : "evaluated_under"
    PumpAsset ||--o{ WorkOrder : "targets"
    
    Inspection ||--|| AudioRecording : "captures"
    Inspection ||--o| VibrationRecording : "records"
    Inspection ||--o| AnomalyEvent : "triggers"
    
    AudioRecording ||--|| RecordingQualityReport : "evaluates"
    AudioRecording ||--|| ExtractedFeature : "produces"
    
    VibrationRecording ||--|| VibrationQualityReport : "evaluates"
    VibrationRecording ||--|| ExtractedVibrationFeature : "produces"
    
    AcousticBaseline ||--o{ BaselineVersion : "versioned_into"
    
    WorkOrder ||--o| MaintenanceRecord : "completed_by"
    WorkOrder ||--o| TechnicianVerification : "verified_by"
```

---

## 3. Database Schema Summary (17 Models)

| Entity / Table Name | Purpose | Primary Key | Foreign Keys / Relationships |
|---|---|---|---|
| `users` | RBAC accounts (Technician, Operator, Lead, Admin) | `id` (Integer) | Optional `role_id` $\rightarrow$ `roles.id` |
| `roles` | RBAC role definitions and JSON permission maps | `id` (Integer) | Has many `users` |
| `pump_assets` | Community water pump technical specifications | `id` (Integer) | `assigned_technician_id` $\rightarrow$ `users.id` |
| `inspections` | Standardized capture event headers | `id` (Integer) | `pump_id` $\rightarrow$ `pump_assets.id`, `technician_id` $\rightarrow$ `users.id` |
| `audio_recordings` | Raw & processed audio WAV storage keys & metadata | `id` (Integer) | Unique `inspection_id` $\rightarrow$ `inspections.id` |
| `recording_quality_reports` | Audio quality evaluation metrics & messages | `id` (Integer) | Unique `audio_recording_id` $\rightarrow$ `audio_recordings.id` |
| `extracted_features` | 38 Librosa acoustic feature vectors & summary stats | `id` (Integer) | Unique `audio_recording_id` $\rightarrow$ `audio_recordings.id` |
| `vibration_recordings` | Casing accelerometer sample summaries & FFT spectra | `id` (Integer) | Unique `inspection_id` $\rightarrow$ `inspections.id` |
| `vibration_quality_reports` | Accelerometer sampling rate, jitter & motion tests | `id` (Integer) | Unique `vibration_recording_id` $\rightarrow$ `vibration_recordings.id` |
| `extracted_vibration_features` | 12 Vibration feature vectors & statistical summaries | `id` (Integer) | Unique `vibration_recording_id` $\rightarrow$ `vibration_recordings.id` |
| `acoustic_baselines` | Master baseline header per pump asset | `id` (Integer) | Unique `pump_id` $\rightarrow$ `pump_assets.id` |
| `baseline_versions` | Versioned mean/std vectors & Isolation Forest artifacts | `id` (Integer) | `baseline_id` $\rightarrow$ `acoustic_baselines.id`, `approved_by_id` $\rightarrow$ `users.id` |
| `anomaly_events` | Hybrid screening scores, status & diagnostic notes | `id` (Integer) | Unique `inspection_id` $\rightarrow$ `inspections.id`, `pump_id` $\rightarrow$ `pump_assets.id` |
| `priority_assessments` | 5-Factor community impact priority scores (0–100) | `id` (Integer) | `pump_id` $\rightarrow$ `pump_assets.id`, `anomaly_event_id` $\rightarrow$ `anomaly_events.id` |
| `work_orders` | Structured maintenance tickets & dispatch records | `id` (Integer) | `pump_id` $\rightarrow$ `pump_assets.id`, `assigned_technician_id` $\rightarrow$ `users.id` |
| `maintenance_records` | Physical observations, confirmed cause, work performed | `id` (Integer) | Unique `work_order_id` $\rightarrow$ `work_orders.id`, `technician_id` $\rightarrow$ `users.id` |
| `technician_verifications` | Post-repair acoustic sign-off & Before/After comparison | `id` (Integer) | Unique `work_order_id` $\rightarrow$ `work_orders.id`, `post_repair_inspection_id` $\rightarrow$ `inspections.id` |

---

## 4. Storage Subsystem & Directory Layout

Audio WAV files and serialized machine learning artifacts are stored off-database to maintain high relational query performance:

```text
storage/
├── audio/
│   ├── pump_1/
│   │   ├── raw/                 # Original captured audio uploads
│   │   │   └── capture_176412.webm
│   │   └── processed/           # Standardized 22,050 Hz PCM mono WAVs
│   │       └── capture_176412_processed.wav
│   ├── pump_2/
│   └── pump_3/
└── models/                      # Serialized Isolation Forest models (.pkl)
    ├── pump_1_v1.pkl
    ├── pump_2_v1.pkl
    └── pump_3_v1.pkl
```
