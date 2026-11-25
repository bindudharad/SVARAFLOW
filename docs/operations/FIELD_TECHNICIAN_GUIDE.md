# Field Technician Standard Operating Procedure — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Daily Inspection Procedure (Step-by-Step)

```mermaid
flowchart TD
    A[Arrive at Community Pump Shed] --> B{Pump Running Normally?}
    B -->|No/Stopped| LogStopped[Log Operating State: STOPPED & Report to Operator]
    B -->|Yes| SafetyCheck[Conduct Visual & Electrical Safety Check]
    SafetyCheck --> CasingPlacement[Position Phone Flat Against Bearing Casing]
    CasingPlacement --> OpenApp[Open SVARAFLOW PWA at /record]
    OpenApp --> SelectAsset[Select Pump Code e.g. P-014]
    SelectAsset --> TapRecord[Tap 'Start 10s Capture']
    TapRecord --> HoldSteady[Hold Device Firmly & Stationary for 10s]
    HoldSteady --> ReviewQuality{Quality Gate Check}
    ReviewQuality -->|REJECTED| ReRecord[Read Rejection Message & Re-Capture]
    ReviewQuality -->|ACCEPTABLE/WARNING| Submit[Tap 'Submit Inspection']
    Submit --> SyncCheck{Online Connection?}
    SyncCheck -->|Online| Success[View Instant Screening Score]
    SyncCheck -->|Offline| OfflineStore[Stored in Offline Queue for Auto-Sync]
```

---

## 2. Mandatory Electrical & Mechanical Safety Rules

> [!CAUTION]
> **ELECTRICAL & MECHANICAL SAFETY MANDATE:**  
> 1. **Zero Contact Near Exposed High Voltage:** Never place smartphone, fingers, or cables near exposed terminal boxes, ungrounded junction covers, or wet electrical conduits.
> 2. **Clearance from Rotating Couplings:** Keep smartphone and clothing at least 30 cm away from exposed rotating shafts, belt pulleys, or unshielded flexible couplings.
> 3. **Approved Casing Touch Points:** Place smartphone flat against the cast-iron outer motor bearing housing (drive-end or non-drive-end) or machined stator casing ribs. Do not place on thin sheet-metal fan cowlings or vibrating sheet covers.

---

## 3. Submitting Physical Repair Logs (Work Order Completion)

When dispatched to complete a work order:
1. Navigate to `/work-orders/[id]`.
2. Inspect the pump and document actual physical findings:
   - **Physical Observations:** e.g., *"Heavy axial play in drive-end bearing, debris clogging inlet strainer."*
   - **Confirmed Cause:** e.g., *"Bearing raceway spalling and suction line cavitation."*
   - **Work Performed:** e.g., *"Replaced drive-end bearing, cleared inlet strainer, dynamic shaft realignment."*
   - **Parts Replaced:** e.g., *"SKF 6308-2Z, O-Ring seal set."*
3. Tap **"Submit Repair Completion"**.
4. **MANDATORY NEXT STEP:** Immediately capture a 10-second post-repair recording by clicking **"Record Post-Repair Audio"**. The work order cannot be closed without post-repair verification evidence.
