# Pump Asset & Baseline Management API — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/api/routes/assets.py`  

---

## 1. Asset Endpoints

### 1.1 List Pump Assets
`GET /api/assets`

**Query Parameters:**
- `status` (Optional): Filter by asset status (`STABLE`, `MONITORING`, `INSPECTION_REQUIRED`, `UNDER_MAINTENANCE`, `OFFLINE`).

**Response (`200 OK`):**
Array of `PumpAssetOut` objects.

---

### 1.2 Create Pump Asset
`POST /api/assets`

**Authorization:** Requires `SYSTEM_OPERATOR`, `MAINTENANCE_LEAD`, or `ADMINISTRATOR`.

**Request Body (`application/json`):**
```json
{
  "pump_code": "P-044",
  "name": "West Lake Borewell Booster",
  "location": "Ward 4 — West Lake Road",
  "gps_lat": 12.9716,
  "gps_lng": 77.5946,
  "pump_type": "Submersible Centrifugal 7.5HP",
  "installation_date": "2024-03-15",
  "operating_state": "RUNNING_NORMAL",
  "description": "Critical community booster with no backup tank.",
  "households_dependent": 420,
  "has_backup_storage": false,
  "storage_buffer_hours": 0.0,
  "assigned_technician_id": 1,
  "status": "MONITORING"
}
```

**Response (`201 Created`):** Returns created `PumpAssetOut` entity and automatically provisions a linked `AcousticBaseline` record (`status: NOT CREATED`).

---

### 1.3 Approve Samples into Baseline
`POST /api/assets/{id}/baseline/approve`

**Authorization:** Requires `MAINTENANCE_LEAD` or `ADMINISTRATOR`.

**Request Body (`application/json`):**
```json
{
  "recording_ids": [21, 22, 23, 24, 25],
  "approval_notes": "All 5 recordings verified during healthy commissioning run."
}
```

**Behavior:**
1. Validates that all recordings belong to this pump, have non-rejected quality, and have extracted feature vectors.
2. If total approved samples $\ge 5$, computes mean and std vectors, trains and saves the `IsolationForest` model, and transitions baseline status to `ACTIVE`.

**Response (`200 OK`):** Returns updated `AcousticBaselineOut` object with new `active_version_id`.
