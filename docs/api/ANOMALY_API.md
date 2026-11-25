# Anomaly Screening & Priority Queue API — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/api/routes/operations.py`  

---

## 1. Priority Queue Endpoint

`GET /api/priority-queue`

**Authorization:** Requires authenticated token.

**Description:**
Returns a real-time prioritized triage queue of all registered pumps, sorted in descending order of calculated `priority_score` (0.0 to 100.0).

**Response (`200 OK`):**
```json
[
  {
    "pump_id": 1,
    "pump_code": "P-014",
    "pump_name": "North Hamlet Borewell Booster (Demo)",
    "location": "Ward 2 — North Hamlet",
    "operating_state": "RUNNING_NORMAL",
    "households_dependent": 380,
    "has_backup_storage": false,
    "storage_buffer_hours": 0.0,
    "priority_score": 88.5,
    "priority_level": "HIGH PRIORITY",
    "latest_anomaly_score": 0.839,
    "anomaly_category": "SIGNIFICANT_DEVIATION",
    "recommended_action": "Priority physical inspection required"
  },
  {
    "pump_id": 2,
    "pump_code": "P-022",
    "pump_name": "East Reservoir Transfer Pump (Demo)",
    "location": "Sector 5 — East Overhead Tank",
    "operating_state": "RUNNING_NORMAL",
    "households_dependent": 160,
    "has_backup_storage": true,
    "storage_buffer_hours": 8.0,
    "priority_score": 46.2,
    "priority_level": "MEDIUM PRIORITY",
    "latest_anomaly_score": 0.442,
    "anomaly_category": "MILD_DEVIATION",
    "recommended_action": "Close acoustic & vibration monitoring"
  }
]
```

---

## 2. Anomaly Events Endpoints

### 2.1 List Anomaly Events
`GET /api/anomalies`

**Query Parameters:**
- `pump_id` (Optional Integer): Filter by pump asset ID.
- `category` (Optional String): Filter by category (`NORMAL`, `MILD_DEVIATION`, `SIGNIFICANT_DEVIATION`, `INSUFFICIENT_BASELINE`).
- `limit` (Optional Integer, default 100).

**Response (`200 OK`):** Array of `AnomalyEventOut` objects.

---

### 2.2 Get Anomaly Event Detail
`GET /api/anomalies/{anomaly_id}`

**Response (`200 OK`):**
```json
{
  "id": 8,
  "pump_id": 1,
  "inspection_id": 23,
  "anomaly_score": 0.839,
  "audio_anomaly_score": 0.812,
  "vibration_anomaly_score": 0.889,
  "category": "SIGNIFICANT_DEVIATION",
  "modality_status": "DUAL_MODALITY",
  "confidence_level": "HIGH",
  "fusion_method": "weighted_sensor_fusion",
  "baseline_sample_count": 5,
  "model_version": "hybrid-fusion-v1",
  "recording_quality": "ACCEPTABLE",
  "reliability_indicator": "Confidence: HIGH (DUAL_MODALITY)",
  "explanation": "High acoustic/vibration anomaly detected relative to baseline. Priority physical inspection recommended.",
  "feature_deviations": {
    "spectral_centroid_mean": {
      "modality": "audio",
      "feature": "spectral_centroid_mean",
      "z_score": 4.82,
      "deviation_pct": 85.4
    },
    "vibration_rms_magnitude": {
      "modality": "vibration",
      "feature": "vibration_rms_magnitude",
      "z_score": 5.12,
      "deviation_pct": 142.0
    }
  },
  "recommended_action": "Priority physical inspection required",
  "is_repeated_deviation": true,
  "created_at": "2026-11-25T16:55:00Z"
}
```
