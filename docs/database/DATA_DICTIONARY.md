# Comprehensive Data Dictionary — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Models  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/models/models.py`  

---

## 1. Table: `pump_assets`

Stores municipal and community water pump master assets.

| Column Name | SQL Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Auto (PK) | Unique primary key ID. |
| `pump_code` | `VARCHAR(50)` | No | — | Unique asset code (e.g., `P-014`). Indexed. |
| `name` | `VARCHAR(150)` | No | — | Human-readable name (e.g., "North Hamlet Booster"). |
| `location` | `VARCHAR(255)` | No | — | Ward, sector, or village descriptive location. |
| `gps_lat` | `FLOAT` | Yes | `NULL` | WGS-84 latitude coordinate. |
| `gps_lng` | `FLOAT` | Yes | `NULL` | WGS-84 longitude coordinate. |
| `pump_type` | `VARCHAR(100)`| No | — | Mechanical type (Submersible, Centrifugal, Vertical Turbine). |
| `installation_date` | `VARCHAR(50)` | Yes | `NULL` | Date of installation. |
| `operating_state` | `VARCHAR(50)` | No | `'RUNNING_NORMAL'` | Operational state: `RUNNING_NORMAL`, `RUNNING_UNDER_LOAD`, `IDLE`, `STOPPED`. |
| `description` | `TEXT` | Yes | `NULL` | Technical or historical notes. |
| `households_dependent`| `INTEGER` | No | `0` | Number of families relying on this water point. |
| `has_backup_storage` | `BOOLEAN` | No | `FALSE` | Whether an elevated tank / buffer exists. |
| `storage_buffer_hours`| `FLOAT` | No | `0.0` | Hours of water reserve before dry taps. |
| `last_maintenance_date`| `TIMESTAMP` | Yes | `NULL` | Date of previous physical overhaul. |
| `assigned_technician_id`| `INTEGER` | Yes | `NULL` | Foreign key referencing `users.id`. |
| `status` | `VARCHAR(50)` | No | `'MONITORING'` | `STABLE`, `MONITORING`, `INSPECTION_REQUIRED`, `UNDER_MAINTENANCE`, `OFFLINE`. |
| `is_demo_data` | `BOOLEAN` | No | `FALSE` | Flag indicating synthetic demonstration data. |
| `created_at` | `TIMESTAMP` | No | `utcnow()` | Creation timestamp. |
| `updated_at` | `TIMESTAMP` | No | `utcnow()` | Last update timestamp. |

---

## 2. Table: `anomaly_events`

Stores hybrid screening anomaly scores and model inferences.

| Column Name | SQL Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Auto (PK) | Unique primary key ID. |
| `pump_id` | `INTEGER` | No | — | FK referencing `pump_assets.id`. Indexed. |
| `inspection_id` | `INTEGER` | No | — | FK referencing `inspections.id`. Unique. |
| `baseline_version_id` | `INTEGER` | Yes | `NULL` | FK referencing `baseline_versions.id`. |
| `anomaly_score` | `FLOAT` | Yes | `NULL` | Fused hybrid score ($0.00$ to $1.00$). |
| `audio_anomaly_score` | `FLOAT` | Yes | `NULL` | Acoustic Isolation Forest score ($0.00$ to $1.00$). |
| `vibration_anomaly_score`| `FLOAT` | Yes | `NULL` | Accelerometer vibration z-score anomaly score ($0.00$ to $1.00$). |
| `category` | `VARCHAR(50)` | No | — | `NORMAL`, `MILD_DEVIATION`, `SIGNIFICANT_DEVIATION`, `INSUFFICIENT_BASELINE`. |
| `modality_status` | `VARCHAR(50)` | No | `'DUAL_MODALITY'`| `DUAL_MODALITY`, `AUDIO_ONLY`, `VIBRATION_ONLY`, `INSUFFICIENT`. |
| `confidence_level` | `VARCHAR(30)` | No | `'HIGH'` | `HIGH`, `MODERATE`, `LOW`, `NONE`. |
| `fusion_method` | `VARCHAR(60)` | No | `'weighted_sensor_fusion'` | Fusion algorithm descriptor. |
| `baseline_sample_count` | `INTEGER` | No | `0` | Number of approved samples in active baseline. |
| `model_version` | `VARCHAR(60)` | No | `'hybrid-fusion-v1'` | ML release identifier. |
| `recording_quality` | `VARCHAR(30)` | No | — | Overall signal quality classification. |
| `reliability_indicator` | `VARCHAR(50)` | No | — | Human-readable confidence summary string. |
| `explanation` | `TEXT` | No | — | Diagnostic summary of screening findings. |
| `feature_deviations` | `JSON` | No | `{}` | JSON map of top contributing features and z-scores. |
| `recommended_action` | `VARCHAR(60)` | No | — | Recommended operational next step. |
| `is_repeated_deviation` | `BOOLEAN` | No | `FALSE` | True if consecutive recent inspections also deviated. |
| `is_demo_data` | `BOOLEAN` | No | `FALSE` | Demonstration data indicator. |
| `created_at` | `TIMESTAMP` | No | `utcnow()` | Record creation timestamp. |

---

## 3. Table: `priority_assessments`

Stores community-impact triage calculations.

| Column Name | SQL Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Auto (PK) | Unique primary key ID. |
| `pump_id` | `INTEGER` | No | — | FK referencing `pump_assets.id`. Indexed. |
| `anomaly_event_id` | `INTEGER` | Yes | `NULL` | FK referencing `anomaly_events.id`. |
| `priority_score` | `FLOAT` | No | — | Overall urgency index ($0.0$ to $100.0$). |
| `priority_level` | `VARCHAR(40)` | No | — | `HIGH PRIORITY`, `MEDIUM PRIORITY`, `LOW PRIORITY`, `INSUFFICIENT EVIDENCE`. |
| `factor_breakdown` | `JSON` | No | — | JSON object with individual sub-scores for 5 factors. |
| `weights_used` | `JSON` | No | — | JSON object capturing the weight percentages applied. |
| `recommended_action` | `VARCHAR(120)`| No | — | Triage directive for operators. |
| `is_demo_data` | `BOOLEAN` | No | `FALSE` | Demonstration data flag. |
| `created_at` | `TIMESTAMP` | No | `utcnow()` | Calculation timestamp. |
