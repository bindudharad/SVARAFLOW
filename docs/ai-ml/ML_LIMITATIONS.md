# Machine Learning Limitations & Boundary Analysis — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified Scientific Disclosure  
**Last Updated:** 2026-11-25  
**Source of Information:** Engineering Tests, Acoustic Theory, Sensor Physics  

---

## 1. Physical Sensor Constraints

### 1.1 Accelerometer Nyquist Frequency Ceiling
- **Browser Event Limitation:** The HTML5 `DeviceMotionEvent` operates at the mercy of mobile operating system dispatch loops, delivering samples typically between $50 \text{ Hz}$ and $100 \text{ Hz}$ (rarely up to $200 \text{ Hz}$).
- **Nyquist Limit:** A $60 \text{ Hz}$ sampling rate yields a Nyquist ceiling of $f_{\text{Nyquist}} = 30 \text{ Hz}$.
- **Implication:** The smartphone accelerometer can detect low-frequency structural unbalance ($10–25 \text{ Hz}$) and fundamental rotational harmonics (1,450 RPM synchronous = $24.1 \text{ Hz}$), but **cannot** observe high-frequency ultrasonic bearing pass frequencies ($> 1,000 \text{ Hz}$).
- **Mitigation:** High-frequency phenomena are captured by the acoustic microphone ($f_s = 22,050 \text{ Hz}$, Nyquist $11,025 \text{ Hz}$), perfectly complementing the accelerometer.

### 1.2 Handheld Casing Coupling Variations
- Handheld contact introduces human grip damping and slight angle variations between captures.
- **Mitigation:** The pipeline computes normalized dimensionless metrics (Crest Factor, Kurtosis, dominant peak ratios) rather than relying solely on raw absolute amplitude. In Phase 2, a 3D-printed magnetic alignment bracket will be piloted.

---

## 2. Environmental & Acoustic Interference

### 2.1 External Environmental Noise
- Passing diesel trucks, nearby backup generators, heavy rain, or voices speaking close to the microphone can contaminate acoustic features.
- **Mitigation:**
  - Automated SNR and silence threshold checks reject contaminated samples before model evaluation.
  - The casing accelerometer is physically coupled to the pump metal and remains immune to airborne traffic noise, maintaining screening fidelity.

### 2.2 Operating State Changes
- A pump operating at low discharge head or throttled suction sounds naturally different from normal operation.
- **Mitigation:** Every inspection records the `operating_state` (`RUNNING_NORMAL`, `RUNNING_UNDER_LOAD`, `IDLE`, `STOPPED`). Inspections should only be compared against baselines captured in the identical operating state.

---

## 3. Boundary Affirmation: Non-Diagnostic System

> [!WARNING]
> **Strict Operational Guardrail:**  
> SVARAFLOW must never be configured to output mechanical diagnoses such as *"Replace SKF 6308 bearing immediately."*
> The system outputs:
> - **Statistical Status:** `SIGNIFICANT_DEVIATION`
> - **Empirical Anomaly Score:** `0.84 / 1.00`
> - **Physical Evidence:** Elevated 24.5 Hz vibration harmonics, +85% shift in spectral centroid.
> - **Action:** Dispatch technician for physical ground-truth inspection.
