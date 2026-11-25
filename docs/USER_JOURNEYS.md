# User Journeys & Operational Workflows — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against System Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** Frontend Application Routes, Backend API Endpoints  

---

## 1. End-to-End Operational Lifecycle Journey

```mermaid
sequenceDiagram
    autonumber
    actor Tech as Field Technician (Aarav)
    participant PWA as Mobile Web Client
    participant API as FastAPI Backend
    participant DB as Database
    actor Op as System Operator (Meera)
    actor Lead as Maintenance Lead (Vikram)

    Note over Tech,PWA: Phase 1: Routine Capture in Field
    Tech->>PWA: Opens /record, selects Pump P-014
    PWA->>Tech: Displays Casing Placement Safety Banner
    Tech->>PWA: Holds phone against casing & taps Record
    PWA->>PWA: Captures 10s audio + 3-axis accelerometer
    PWA->>API: POST /api/audio/upload (Multipart + Vibration JSON)
    API->>API: Quality Gate & Feature Extraction (Librosa + FFT)
    API->>API: Isolation Forest & Hybrid Fusion Screening
    API->>API: Compute Community Priority Score (83.9 / 100)
    API->>DB: Store Inspection, Recording, Quality, Anomaly, Priority
    API-->>PWA: Return Inspection Summary

    Note over Op,API: Phase 2: Priority Triage & Dispatch
    Op->>PWA: Views /priority queue
    PWA->>API: GET /api/priority-queue
    API-->>PWA: Returns ranked queue (P-014 ranked #1)
    Op->>PWA: Clicks "Generate Work Order"
    PWA->>API: POST /api/work-orders (P-014, High Priority)
    API->>DB: Create WorkOrder WO-20261125-63F43
    Op->>PWA: Assigns Work Order to Aarav Patel

    Note over Tech,PWA: Phase 3: Physical Inspection & Repair
    Tech->>PWA: Receives assignment at /work-orders/1
    Tech->>Tech: Inspects pump: discovers drive-end bearing pitting & cavitation
    Tech->>Tech: Replaces SKF 6308-2Z bearing & clears strainer
    Tech->>PWA: Enters physical observations, root cause, work performed
    PWA->>API: POST /api/work-orders/1/complete
    API->>DB: Status -> REPAIR COMPLETED

    Note over Tech,Lead: Phase 4: Post-Repair Verification & Sign-off
    Tech->>PWA: Captures 10s post-repair audio & vibration
    PWA->>API: POST /api/audio/upload (is_post_repair=true, work_order_id=1)
    API->>DB: Store Post-Repair Inspection
    Lead->>PWA: Reviews /work-orders/1 comparison view
    PWA->>API: GET /api/work-orders/1/comparison
    API-->>PWA: Returns Before/After waveforms, spectrograms, & feature deltas
    Lead->>PWA: Approves verification & closes work order
    PWA->>API: POST /api/work-orders/1/verify (issue_resolved=true)
    API->>DB: Status -> VERIFIED -> CLOSED
```

---

## 2. Key Role-Specific Journeys

### Journey 1: Field Technician Offline Routine Inspection
1. **Context:** Technician travels to remote village pump `P-022` with zero mobile data reception.
2. **Action:**
   - Opens SVARAFLOW PWA; the offline status pill indicates `OFFLINE (X pending)`.
   - Selects `P-022`, sets operating state to `RUNNING_NORMAL`, distance to `1.0m`.
   - Starts 10-second capture. Both audio and casing vibration are recorded.
   - Clicks "Submit Inspection".
3. **System Behavior:**
   - Client detects offline network state (`navigator.onLine === false`).
   - Caches audio blob, vibration time-series array, and metadata into IndexedDB store with a unique idempotency key (`offline_17641...`).
   - Displays confirmation: *"Recording saved to Offline Queue. Will sync automatically upon reconnection."*
4. **Resolution:**
   - Upon returning to town, the device detects network restoration.
   - Background worker calls `syncAllPendingOffline()`, flushes queue, and updates status to `UPLOADED`.

---

### Journey 2: Maintenance Lead Baseline Approval
1. **Context:** A newly installed 7.5 HP centrifugal pump (`P-035`) needs an approved baseline before entering automated screening.
2. **Action:**
   - Technician captures 5 separate 10-second recordings over 3 days under verified healthy conditions.
   - Maintenance Lead opens `/assets/35`.
   - Baseline card shows `Status: BUILDING (5 / 5 approved samples required)`.
   - Lead inspects waveforms and spectrograms of all 5 recordings to ensure no background noise contamination.
   - Clicks "Approve Baseline Version 1".
3. **System Behavior:**
   - Backend computes feature mean vector and standard deviation vector across all 5 samples.
   - Trains and serializes the pump-specific Isolation Forest model (`storage/models/pump_35_v1.pkl`).
   - Transitions baseline status to `ACTIVE`.
   - Future inspections are automatically evaluated against this calibrated baseline.

---

### Journey 3: System Operator Emergency Priority Re-Weighting
1. **Context:** A regional heatwave dries up surface canals; household water reliance shifts 100% to borewells.
2. **Action:**
   - Operator and Administrator navigate to `/settings`.
   - Adjusts community priority weights:
     - `households_dependent` increased from 0.25 to 0.35.
     - `backup_vulnerability` increased from 0.20 to 0.25.
     - `anomaly_severity` adjusted from 0.35 to 0.25.
   - Clicks "Save Weights Configuration".
3. **System Behavior:**
   - Backend updates `application_settings` table and logs action in `audit_logs`.
   - Priority queue immediately recalculates rankings; pumps serving larger populations without backup tanks move to the top of the queue.
