# Work Order & Repair Verification API — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/api/routes/operations.py`  

---

## 1. Work Order Lifecycle Workflow

```mermaid
stateDiagram-v2
    [*] --> OPEN : POST /api/work-orders
    OPEN --> ASSIGNED : POST /api/work-orders/{id}/assign
    ASSIGNED --> IN_PROGRESS : Technician Arrives
    IN_PROGRESS --> REPAIR_COMPLETED : POST /api/work-orders/{id}/complete
    REPAIR_COMPLETED --> VERIFIED : POST /api/work-orders/{id}/verify (Post-Repair Audio)
    VERIFIED --> CLOSED : Lead Closeout
    CLOSED --> [*]
```

---

## 2. Endpoints

### 2.1 Create Work Order
`POST /api/work-orders`

**Authorization:** Requires `SYSTEM_OPERATOR`, `MAINTENANCE_LEAD`, or `ADMINISTRATOR`.

**Request Body (`application/json`):**
```json
{
  "pump_id": 1,
  "priority": "HIGH PRIORITY",
  "reason": "North Hamlet booster abnormal acoustic and vibration harmonics observed",
  "instructions": "Inspect drive-end bearing and suction line for cavitation.",
  "due_date": "2026-11-28T18:00:00Z"
}
```

**Response (`201 Created`):**
Returns `WorkOrderOut` with a unique human-readable code: `work_order_code: "WO-20261125-63F43"`, status `OPEN`. Sets pump status to `UNDER_MAINTENANCE`.

---

### 2.2 Assign Work Order to Technician
`POST /api/work-orders/{id}/assign`

**Request Body (`application/json`):**
```json
{
  "technician_id": 1
}
```

**Response (`200 OK`):** Updates status to `ASSIGNED` and assigns `assigned_technician_id`.

---

### 2.3 Submit Technician Physical Repair Findings
`POST /api/work-orders/{id}/complete`

**Authorization:** Requires `FIELD_TECHNICIAN`, `MAINTENANCE_LEAD`, or `ADMINISTRATOR`.

**Request Body (`application/json`):**
```json
{
  "physical_observations": "Drive-end bearing race pitting and impeller cavitation erosion confirmed.",
  "confirmed_cause": "Bearing fatigue and suction strainer restriction",
  "work_performed": "Replaced drive-end bearing assembly, cleaned inlet mesh, realigned motor coupling.",
  "parts_replaced": "SKF Deep-Groove Ball Bearing 6308-2Z, O-Ring seal set",
  "technician_comments": "Pump started smoothly. Awaiting post-repair acoustic verification."
}
```

**Response (`200 OK`):** Stores `MaintenanceRecord` entity and updates status to `REPAIR COMPLETED`.

---

### 2.4 Verify Post-Repair Inspection
`POST /api/work-orders/{id}/verify`

**Authorization:** Requires `MAINTENANCE_LEAD` or `ADMINISTRATOR`.

**Request Body (`application/json`):**
```json
{
  "post_repair_inspection_id": 25,
  "issue_resolved": true,
  "verification_notes": "Acoustic baseline alignment restored. Spectral centroid and RMS returned to nominal range.",
  "recalibration_recommended": false
}
```

**Response (`200 OK`):** Creates `TechnicianVerification` entity and transitions status to `VERIFIED`.

---

### 2.5 Retrieve Before-and-After Comparison
`GET /api/work-orders/{id}/comparison`

**Response (`200 OK`):**
```json
{
  "work_order_id": 1,
  "work_order_code": "WO-20261125-63F43",
  "issue_resolved": true,
  "verification_notes": "Acoustic baseline alignment restored.",
  "recalibration_recommended": false,
  "before": {
    "inspection_id": 24,
    "recorded_at": "2026-11-25T14:30:00Z",
    "recording_id": 24,
    "waveform_summary": { ... },
    "spectrogram_summary": { ... },
    "vibration_summary": { ... }
  },
  "after": {
    "inspection_id": 25,
    "recorded_at": "2026-11-25T16:45:00Z",
    "recording_id": 25,
    "waveform_summary": { ... },
    "spectrogram_summary": { ... },
    "vibration_summary": { ... }
  },
  "feature_comparison": {
    "spectral_centroid_hz": {"before": 2480.5, "after": 1340.2, "delta": -1140.3},
    "rms_energy": {"before": 0.385, "after": 0.125, "delta": -0.260},
    "spectral_rolloff_hz": {"before": 4200.0, "after": 2100.0, "delta": -2100.0},
    "before_anomaly_score": 0.839,
    "after_anomaly_score": 0.142
  }
}
```
