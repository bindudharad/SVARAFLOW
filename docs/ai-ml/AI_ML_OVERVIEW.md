# AI/ML Philosophy & Engineering Principles — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/ml/`, `anomaly.py`, `hybrid.py`  

---

## 1. Core AI/ML Paradigm: Unsupervised Anomaly Screening

In traditional predictive maintenance projects, teams often attempt to train deep convolutional neural networks (e.g., ResNet, Audio Spectrogram Transformer) to perform **supervised multi-class fault classification** (e.g., Class 0 = Healthy, Class 1 = Inner Race Bearing Fault, Class 2 = Cavitation, Class 3 = Shaft Misalignment).

In real-world community water pump infrastructure, **supervised classification fails completely**:
1. **Severe Class Imbalance & Lack of Ground-Truth Labels:** Over 99% of captured audio represents healthy running pumps. There are no labeled open-source audio datasets of failing rural borewell pumps.
2. **Acoustic Environment Variance (Domain Shift):** A 5 HP submersible pump inside a concrete pump house has reverberations completely distinct from an outdoor booster pump on a steel skid. A universal model trained in one room misclassifies healthy pumps in another room as broken.
3. **Hardware Variability:** Different smartphone microphones have distinct internal frequency equalization curves.

### SVARAFLOW's Scientific Solution: The Asset-Specific Baseline Paradigm
Instead of trying to recognize specific failure modes, SVARAFLOW solves an **unsupervised novelty detection problem**:
> *"Has this specific pump's acoustic or vibrational profile deviated significantly from its own verified healthy operating baseline?"*

```mermaid
flowchart TD
    subgraph CalibrationPhase [Baseline Calibration Phase]
        S1[Sample 1] & S2[Sample 2] & S3[Sample 3] & S4[Sample 4] & S5[Sample 5]
        S1 & S2 & S3 & S4 & S5 --> MeanVector[Compute Feature Mean Vector mu]
        S1 & S2 & S3 & S4 & S5 --> StdVector[Compute Feature Std Vector sigma]
        S1 & S2 & S3 & S4 & S5 --> TrainIF[Train Pump Isolation Forest Model]
    end

    subgraph InspectionPhase [Daily Inspection Phase]
        NewSample[New 10s Dual Capture] --> Extr[Extract 38 Audio + 12 Vibration Features]
        Extr --> QualityCheck{Quality Gate Passed?}
        QualityCheck -->|No| Reject[Reject & Prompt Re-Record]
        QualityCheck -->|Yes| Normalize[Z-Score Normalize against mu & sigma]
        Normalize --> InferIF[Isolation Forest Inference]
        Normalize --> InferVib[Vibration Mahalanobis Z-Score]
        InferIF & InferVib --> Fusion[Weighted Fusion Score 0.00 to 1.00]
        Fusion --> AnomalyAlert[Output Anomaly Score & Explainable Shifts]
    end
```

---

## 2. Engineering Boundaries & Disclaimers

### Boundary 1: Screening vs. Diagnosis
SVARAFLOW provides **anomaly screening**, not automated mechanical diagnosis. An elevated anomaly score alerts maintenance teams that *unusual acoustic and vibrational energy is present*, prompting physical inspection by a human technician.

### Boundary 2: Hardware Realism
Commercial smartphone accelerometers are micro-electro-mechanical systems (MEMS) sampled via web browser APIs at 50–200 Hz. They cannot measure ultrasonic frequencies (20 kHz–100 kHz) used in lab acoustic emission testing. However, they are highly sensitive to low-frequency mechanical looseness, casing vibration, and structural unbalance (10–50 Hz).

### Boundary 3: Scientific Verification Over "Black Box" Deep Learning
SVARAFLOW avoids opaque end-to-end deep learning. We use deterministic digital signal processing (Librosa STFT, FFT power spectrum) coupled with an interpretable tree ensemble (`IsolationForest`). Every alert includes an explicit list of which specific features shifted and by how many standard deviations.
