# Entity-Relationship Architecture — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/models/models.py`  

---

## 1. Complete Entity-Relationship Diagram

```mermaid
erDiagram
    users {
        int id PK
        string email UK
        string full_name
        string hashed_password
        string role
        int role_id FK
        string phone
        boolean is_active
        datetime created_at
    }

    roles {
        int id PK
        string name UK
        string description
        json permissions
    }

    pump_assets {
        int id PK
        string pump_code UK
        string name
        string location
        float gps_lat
        float gps_lng
        string pump_type
        string operating_state
        int households_dependent
        boolean has_backup_storage
        float storage_buffer_hours
        string status
        int assigned_technician_id FK
    }

    inspections {
        int id PK
        string idempotency_key UK
        int pump_id FK
        int technician_id FK
        datetime recorded_at
        string operating_state
        float recording_distance_m
        string recording_orientation
        boolean is_post_repair
        int work_order_id FK
    }

    audio_recordings {
        int id PK
        int inspection_id FK
        string original_filename
        string storage_key
        string processed_storage_key
        float duration_seconds
        int sample_rate
        json waveform_summary
        json spectrogram_summary
        boolean is_approved_for_baseline
    }

    recording_quality_reports {
        int id PK
        int audio_recording_id FK
        string classification
        float duration_seconds
        float rms_energy
        float peak_amplitude
        float clipping_ratio
        float silence_ratio
        float estimated_snr_db
        json messages
    }

    extracted_features {
        int id PK
        int audio_recording_id FK
        json feature_vector
        json feature_names
        json summary_stats
        string extractor_version
    }

    vibration_recordings {
        int id PK
        int inspection_id FK
        string device_model
        float sampling_rate_hz
        float duration_seconds
        int sample_count
        json raw_data_summary
        json fft_spectrum_summary
    }

    vibration_quality_reports {
        int id PK
        int vibration_recording_id FK
        string classification
        float effective_sample_rate_hz
        float sampling_jitter_ms
        float clipping_ratio
        boolean zero_motion_detected
        json messages
    }

    extracted_vibration_features {
        int id PK
        int vibration_recording_id FK
        json feature_vector
        json feature_names
        json summary_stats
    }

    acoustic_baselines {
        int id PK
        int pump_id FK
        string status
        int active_version_id
        int approved_sample_count
        int min_samples_required
    }

    baseline_versions {
        int id PK
        int baseline_id FK
        int version_number
        json sample_recording_ids
        json feature_mean
        json feature_std
        json vibration_feature_mean
        json vibration_feature_std
        string model_artifact_path
        int approved_by_id FK
    }

    anomaly_events {
        int id PK
        int pump_id FK
        int inspection_id FK
        int baseline_version_id FK
        float anomaly_score
        float audio_anomaly_score
        float vibration_anomaly_score
        string category
        string modality_status
        string confidence_level
        json feature_deviations
        string recommended_action
    }

    priority_assessments {
        int id PK
        int pump_id FK
        int anomaly_event_id FK
        float priority_score
        string priority_level
        json factor_breakdown
        json weights_used
        string recommended_action
    }

    work_orders {
        int id PK
        string work_order_code UK
        int pump_id FK
        int anomaly_event_id FK
        int created_by_id FK
        int assigned_technician_id FK
        string priority
        string status
        text reason
    }

    maintenance_records {
        int id PK
        int work_order_id FK
        int technician_id FK
        text physical_observations
        string confirmed_cause
        text work_performed
        text parts_replaced
    }

    technician_verifications {
        int id PK
        int work_order_id FK
        int verified_by_id FK
        int pre_repair_inspection_id FK
        int post_repair_inspection_id FK
        boolean issue_resolved
        json feature_comparison
    }

    roles ||--o{ users : "assigns"
    users ||--o{ pump_assets : "manages"
    users ||--o{ inspections : "records"
    pump_assets ||--o{ inspections : "contains"
    pump_assets ||--|| acoustic_baselines : "profiles"
    inspections ||--|| audio_recordings : "attaches"
    inspections ||--o| vibration_recordings : "attaches"
    audio_recordings ||--|| recording_quality_reports : "evaluates"
    audio_recordings ||--|| extracted_features : "yields"
    vibration_recordings ||--|| vibration_quality_reports : "evaluates"
    vibration_recordings ||--|| extracted_vibration_features : "yields"
    acoustic_baselines ||--o{ baseline_versions : "versions"
    inspections ||--o| anomaly_events : "triggers"
    pump_assets ||--o{ priority_assessments : "evaluated"
    pump_assets ||--o{ work_orders : "repairs"
    work_orders ||--o| maintenance_records : "documents"
    work_orders ||--o| technician_verifications : "verifies"
```

---

## 2. Cascade & Deletion Constraints

- **`PumpAsset` Deletion (`cascade="all, delete-orphan"`):** Deleting a pump asset cleanly deletes all child inspections, baselines, anomaly events, priority assessments, and work orders, preventing dangling database references.
- **`Inspection` Deletion (`cascade="all, delete-orphan"`):** Deleting an inspection cleanly deletes its associated `AudioRecording`, `RecordingQualityReport`, `ExtractedFeature`, `VibrationRecording`, `VibrationQualityReport`, and `AnomalyEvent`.
- **`WorkOrder` Deletion (`cascade="all, delete-orphan"`):** Deleting a work order cascades to delete its linked `MaintenanceRecord` and `TechnicianVerification`.
