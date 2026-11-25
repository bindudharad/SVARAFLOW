# SVARAFLOW — Field Validation Pilot Protocol & Deployment Plan
## FOXGLITCH | Prasunex Innovathon 2026 | Round 3

### 1. Executive Summary & Operational Scope
SVARAFLOW is an acoustic-vibration anomaly screening and maintenance prioritization platform engineered for community borewell and booster pump infrastructure. It transforms low-cost smartphones into non-invasive mechanical condition screening sensors without requiring permanent telemetry retrofits, SCADA infrastructure, or hazardous direct physical wiring.

This protocol defines the phased field validation methodology, sensor placement protocols, environmental noise thresholds, and technician verification feedback loops required for robust municipal or rural water-authority deployments.

---

### 2. Physical Placement & Sensor Safety Protocols

#### 2.1 Casing Contact Placement Protocol (Accelerometer Vibration Sensing)
1. **Target Attachment Zone:** Outer drive-end (DE) or non-drive-end (NDE) cast-iron bearing housing, flat machined casing ribs, or motor outer stator flange.
2. **Holding Technique:** Hold the smartphone flat and firmly against the casing using steady thumb-and-finger palm pressure (or magnetic phone mounting clamp) for 10 continuous seconds.
3. **Safety Isolation Gate:**
   - **MANDATORY:** Never place device or hands near rotating shafts, unshielded couplings, exposed belt drives, or open packing glands.
   - **ELECTRICAL HAZARDS:** Under no circumstances should the device come into proximity with terminal junction boxes, wet motor leads, bare copper contacts, or ungrounded conduits.

#### 2.2 Acoustic Capture Protocol (Microphone Audio Sensing)
1. **Distance:** 1.0 meter (±0.2m) calibrated distance from the pump casing front.
2. **Microphone Orientation:** Point phone bottom/microphone port directly toward the pump casing at 45 degrees relative to ground.
3. **Ambient Acoustic Gates:**
   - Pre-capture SNR validation (> 4.0 dB contrast relative to ambient noise floor).
   - Reject capture if road traffic, human conversation (> 65 dBA), or heavy rain occurs during the 10-second capture window.

---

### 3. Pilot Deployment Roadmap (3-Month Phased Rollout)

#### Phase 1: Baseline Calibration & Hardware Profiling (Weeks 1–3)
- **Cohort:** 25 community water pumps across 5 administrative wards (centrifugal, submersible, and vertical turbine).
- **Protocol:** 5 approved baseline recordings captured per pump asset under verified healthy running conditions (`RUNNING_NORMAL`).
- **Device Diversity Matrix:** Standardize capture across 3 representative Android and iOS smartphone tiers (budget, mid-tier, flagship) to train phone-specific calibration baselines.

#### Phase 2: Dual-Modality Monitoring & Priority Triage (Weeks 4–8)
- **Protocol:** Bi-weekly field inspection captures by designated municipal pump operators.
- **Automated Screening:** Hybrid Isolation Forest evaluates acoustic STFT features (38 features) + 3-axis casing vibration FFT spectrum (12 features).
- **Triage Matrix:** Community impact prioritization weights:
  - Anomaly severity & persistence: 35%
  - Dependent households served: 25%
  - Backup tank vulnerability / buffer hours: 20%
  - Historical maintenance repetition: 10%
  - Technician context & days since last overhaul: 10%

#### Phase 3: Work Order Closed-Loop & Post-Repair Verification (Weeks 9–12)
- **Workflow:** High priority screening triggers structured work orders.
- **Physical Ground Truth:** Technicians physically inspect the pump, diagnose root causes (bearing wear, impeller cavitation, misalignment, electrical imbalance), and document findings.
- **Post-Repair Verification:** Post-repair audio and vibration captures are compared against pre-repair states and active baselines to confirm acoustic and mechanical normalization before work order sign-off.

---

### 4. Operational Guardrails & Non-Negotiable Disclaimers
1. **Anomaly Screening vs. Mechanical Diagnosis:** SVARAFLOW flags acoustic and vibrational statistical deviations from asset-specific baselines. It does **not** claim to definitively detect internal mechanical faults without physical technician verification.
2. **Water Quality & Potability:** SVARAFLOW is strictly an electro-mechanical operational screening tool. It does not measure water quality, chemical contaminants, bacterial pathogens, or pressure hydraulics.
3. **Safety & Regulatory Compliance:** System operator recommendations complement, but do not replace, statutory annual safety audits, electrical earth-leakage inspections, or industrial SCADA alarms.
