# Field Validation Pilot Protocol & Deployment Plan — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Operational Scope & Municipal Partner Deployment

SVARAFLOW is engineered for non-invasive community water pump inspection without requiring permanent SCADA telemetry. This protocol defines the 3-month phased field validation methodology, sensor placement protocols, environmental noise thresholds, and technician verification feedback loops.

---

## 2. Sensor Placement & Safety Gates

### 2.1 Casing Contact Placement Protocol (Accelerometer Vibration Sensing)
1. **Target Attachment Zone:** Outer drive-end (DE) or non-drive-end (NDE) cast-iron bearing housing, flat machined casing ribs, or motor outer stator flange.
2. **Holding Technique:** Hold the smartphone flat and firmly against the casing using steady thumb-and-finger palm pressure (or magnetic phone mounting clamp) for 10 continuous seconds.
3. **Safety Isolation Gate:**
   - **MANDATORY:** Never place device or hands near rotating shafts, unshielded couplings, exposed belt drives, or open packing glands.
   - **ELECTRICAL HAZARDS:** Under no circumstances should the device come into proximity with terminal junction boxes, wet motor leads, bare copper contacts, or ungrounded conduits.

### 2.2 Acoustic Capture Protocol (Microphone Audio Sensing)
1. **Distance:** 1.0 meter ($\pm 0.2$m) calibrated distance from the pump casing front.
2. **Microphone Orientation:** Point phone bottom/microphone port directly toward the pump casing at 45 degrees relative to ground.
3. **Ambient Acoustic Gates:** Pre-capture SNR validation ($> 4.0$ dB contrast relative to ambient noise floor). Reject capture if road traffic or human conversation occurs during the 10-second capture window.

---

## 3. Pilot Deployment Roadmap (3-Month Phased Rollout)

### Phase 1: Baseline Calibration & Hardware Profiling (Weeks 1–3)
- **Cohort:** 25 community water pumps across 5 administrative wards (centrifugal, submersible, and vertical turbine).
- **Protocol:** 5 approved baseline recordings captured per pump asset under verified healthy running conditions (`RUNNING_NORMAL`).
- **Device Diversity Matrix:** Standardize capture across 3 representative Android and iOS smartphone tiers to train phone-specific calibration baselines.

### Phase 2: Dual-Modality Monitoring & Priority Triage (Weeks 4–8)
- **Protocol:** Bi-weekly field inspection captures by designated municipal pump operators.
- **Automated Screening:** Hybrid Isolation Forest evaluates acoustic STFT features (38 features) + 3-axis casing vibration FFT spectrum (12 features).
- **Triage Matrix:** Community impact prioritization weights: Anomaly (35%), Households (25%), Backup (20%), Repeat (10%), Technician (10%).

### Phase 3: Work Order Closed-Loop & Post-Repair Verification (Weeks 9–12)
- **Workflow:** High priority screening triggers structured work orders.
- **Physical Ground Truth:** Technicians physically inspect the pump, diagnose root causes, and document findings.
- **Post-Repair Verification:** Post-repair audio and vibration captures are compared against pre-repair states and active baselines to confirm acoustic and mechanical normalization before work order sign-off.
