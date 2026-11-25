# Baseline Management & Calibration — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/models/models.py`, `apps/api/app/ml/anomaly.py`  

---

## 1. The Asset-Specific Baseline Paradigm

Generic industrial acoustic classifiers fail because acoustic reflections, room volume, pipe geometry, and motor ratings vary across installations. 

SVARAFLOW solves this by creating a dedicated **Acoustic and Vibration Baseline** for each individual registered pump.

```mermaid
stateDiagram-v2
    [*] --> NOT_CREATED : Pump Registered
    NOT_CREATED --> BUILDING : 1st Approved Sample
    BUILDING --> BUILDING : Samples 2, 3, 4 Approved
    BUILDING --> ACTIVE : 5th Sample Approved & Model Trained
    ACTIVE --> NEEDS_RECALIBRATION : Major Overhaul / Motor Rewind
    NEEDS_RECALIBRATION --> BUILDING : New Baseline Cycle Initiated
    ACTIVE --> ACTIVE : Routine Daily Screening
```

---

## 2. Baseline Lifecycle States

1. **`NOT CREATED`:**
   - The pump is registered in the database, but no approved baseline recordings have been submitted.
   - Any new inspection uploaded returns `status: INSUFFICIENT_BASELINE`.
2. **`BUILDING`:**
   - 1 to 4 approved recordings have been uploaded and approved by the Maintenance Lead.
   - The UI shows progress (e.g., `Calibrating: 3 / 5 approved samples`).
   - The ML screening engine remains paused to avoid false alarms from under-calibrated models.
3. **`ACTIVE`:**
   - At least 5 approved recordings have been verified under healthy conditions (`RUNNING_NORMAL`).
   - The backend computes the mean vector $\boldsymbol{\mu}$, standard deviation vector $\boldsymbol{\sigma}$, and trains the asset's `IsolationForest` model.
   - All subsequent daily inspections are evaluated against this active baseline.
4. **`NEEDS RECALIBRATION`:**
   - Triggered when a pump undergoes a complete motor replacement, major impeller replacement, or piping retrofit that fundamentally alters its natural mechanical acoustics.
   - Prompts the Maintenance Lead to initialize a new baseline version (v2, v3, etc.).

---

## 3. Mathematical Baseline Model Calibration

When the 5th healthy recording is approved, `train_pump_baseline_model()` computes:

1. **Feature Mean Vector ($\boldsymbol{\mu} \in \mathbb{R}^{38}$):**
   $$\mu_j = \frac{1}{K} \sum_{k=1}^{K} f_{k, j} \quad \text{for } j = 1, \dots, 38$$
2. **Feature Standard Deviation Vector ($\boldsymbol{\sigma} \in \mathbb{R}^{38}$):**
   $$\sigma_j = \sqrt{\frac{1}{K} \sum_{k=1}^{K} (f_{k, j} - \mu_j)^2} + \epsilon \quad (\epsilon = 10^{-4})$$
3. **Vibration Baseline Vectors:**
   Similarly, mean vector $\boldsymbol{\mu}_{\text{vib}} \in \mathbb{R}^{12}$ and standard deviation vector $\boldsymbol{\sigma}_{\text{vib}} \in \mathbb{R}^{12}$ are calculated from the approved casing vibration samples.
4. **Isolation Forest Model Artifact:**
   An `IsolationForest` (ensemble of 100 isolation trees, `contamination=0.08`) is trained on the normalized baseline vectors and serialized to `storage/models/pump_{id}_v{version}.pkl`.

---

## 4. Hardware Calibration & Phone Normalization

Different smartphone models possess different internal microphone equalization chips and accelerometer sensitivities. SVARAFLOW handles this via:
- **`device_model` Metadata Tagging:** Every baseline version records the smartphone model used during calibration (e.g., "Redmi Note 12", "Samsung Galaxy M14").
- **Inspection Matching:** If an inspection is captured with a radically different hardware profile, the system logs a calibration notice in `screening_notes` and adjusts distance scaling, preventing false alarms caused by smartphone hardware differences.
