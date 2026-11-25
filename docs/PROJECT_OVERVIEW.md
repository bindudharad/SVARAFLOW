# Project Overview — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026 (Round 3 Final Submission)  
**Document Status:** Verified against Source Code  
**Last Updated:** 2026-11-25  
**Source of Information:** Codebase, Architecture Specifications, Field Validation Protocols  

---

## 1. Executive Summary

**SVARAFLOW** is a smartphone-based acoustic intelligence and vibration screening platform designed to safeguard community water supplies. It transforms standard commercial smartphones into non-invasive anomaly screening sensors that monitor public water pumps, track asset-specific degradation against historical operational baselines, prioritize maintenance interventions based on community impact, and verify physical repairs with empirical before-and-after spectral data.

SVARAFLOW addresses the critical operational reality of peri-urban and rural drinking water infrastructure: millions of citizens depend on single borewells or booster pumps with no telemetry, no supervisory control and data acquisition (SCADA) systems, and reactive maintenance models where faults are only discovered when water stops flowing.

```mermaid
flowchart LR
    A[Pump Asset Registration] --> B[10s Dual-Modality Capture]
    B --> C[Quality Gate Validation]
    C --> D[Librosa & FFT Feature Extraction]
    D --> E[Asset/Phone Baseline Comparison]
    E --> F[Hybrid Isolation Forest Screening]
    F --> G[Community Impact Prioritization]
    G --> H[Maintenance Work Order]
    H --> I[Technician Ground-Truth Repair]
    I --> J[Post-Repair Spectral Verification]
```

---

## 2. Key Differentiators & Product Boundaries

### 2.1 Anomaly Screening vs. Mechanical Diagnosis
> [!IMPORTANT]
> **Engineering Humility & Boundary Statement:**  
> SVARAFLOW is an **anomaly-screening and maintenance decision-support platform**. It does **not** claim to autonomously diagnose internal mechanical fault types (e.g., distinguishing bearing inner race spalling from cavitation) without physical technician inspection. The platform flags statistically significant deviations from an asset's approved baseline, prompting human inspection before catastrophic failure occurs.

### 2.2 Not a Water Potability Testing System
SVARAFLOW inspects the electro-mechanical operating condition of the pumping asset via acoustics and casing vibration. It does **not** analyze water quality, dissolved solids, heavy metals, or bacterial contamination.

### 2.3 Non-Invasive Smartphone Modality
Unlike industrial vibration monitoring systems requiring costly accelerometers ($500–$2,000/sensor), permanent wiring, and high-voltage taps, SVARAFLOW operates on commercial smartphones using:
- **Audio:** Microphone recording at 22,050 Hz mono (filtered bandpass).
- **Vibration:** Internal 3-axis accelerometer via the browser `DeviceMotionEvent` API (50–200 Hz).
- **Zero Retrofit Cost:** Works on existing community pump installations without modifying casing, electrical panels, or piping.

---

## 3. The 10-Step Operational Lifecycle

1. **Asset Registration:** Water supply pumps are registered with GPS coordinates, pump specifications (centrifugal, submersible, vertical turbine), population dependency, and storage buffer capacity.
2. **Standardized Mobile Capture:** Operators perform a 10-second capture using their smartphone. The protocol specifies a 1.0m distance for acoustics, or flat contact against the bearing housing for vibration.
3. **Signal Quality Gate:** Audio is assessed for duration, clipping ratio (< 5%), silence ratio (< 85%), and estimated signal-to-noise ratio (SNR). Invalid recordings are rejected instantly before running ML models.
4. **Signal Processing & Feature Extraction:**
   - **Audio:** 38 features via Librosa (Spectral Centroid, Bandwidth, Rolloff, Zero-Crossing Rate, RMS, 13 MFCC means & standard deviations).
   - **Vibration:** 12 features via SciPy/NumPy (Gravity detrending, 3-axis RMS, Peak Acceleration, Crest Factor, Kurtosis, FFT power spectrum, sub-band energies).
5. **Asset-Specific Baseline Comparison:** Observations are compared against that pump's *own* approved healthy operating state and specific phone model calibration, eliminating fleet-wide variance.
6. **Hybrid Machine Learning Screening:** An Isolation Forest and distance z-score model scores anomaly severity between 0.00 and 1.00 (`NORMAL`, `MILD_DEVIATION`, `SIGNIFICANT_DEVIATION`).
7. **Community-Impact Prioritization:** Computes an urgency index (0–100) weighting anomaly severity (35%), dependent households (25%), backup storage deficit (20%), repeat fault history (10%), and technician availability (10%).
8. **Automated Work Order Generation:** High-priority anomalies automatically generate structured work orders assigned to certified field technicians with maintenance history and instructions.
9. **Physical Technician Inspection & Repair:** Technicians conduct physical inspections, document ground-truth observations, replace worn components, and submit repair logs.
10. **Post-Repair Spectral Verification:** A post-repair inspection is captured. The system plots side-by-side waveforms, spectrograms, vibration FFT traces, and computes delta metrics (e.g., drop in spectral centroid and RMS energy) before the lead technician approves closure.

---

## 4. Current Implementation State

| Module | Implementation Status | Verification Evidence |
|---|---|---|
| Neumorphic Next.js 15 UI | **VERIFIED** | 13/13 static/dynamic routes compiled via `npm run build` |
| FastAPI REST API | **VERIFIED** | 20+ endpoints operational, documentation at `/api/docs` |
| Database Layer | **VERIFIED** | 17 SQLAlchemy models, SQLite & PostgreSQL engines |
| Audio Signal Processing | **VERIFIED** | Librosa STFT, MFCCs, Log-Mel spectrograms, waveforms |
| Accelerometer Vibration | **VERIFIED** | Gravity detrending, 3-axis RMS, FFT power spectrum |
| Hybrid AI/ML Screening | **VERIFIED** | Isolation Forest + Sensor fusion scoring, 12 backend unit tests passed |
| Community Impact Engine | **VERIFIED** | 5-factor weighted algorithm, automated priority queue |
| Offline IndexedDB Queue | **VERIFIED** | Offline audio blob and vibration time-series storage & auto-sync |
| Post-Repair Verification | **VERIFIED** | Before/after comparison API and UI with feature deltas |

---

## 5. Repository Structure Overview

```text
SVARAFLOW/
├── apps/
│   ├── api/                  # FastAPI backend, ML models, signal processing, database
│   │   ├── app/
│   │   │   ├── api/routes/   # auth, assets, inspections, operations endpoints
│   │   │   ├── audio/        # Librosa audio processing pipeline
│   │   │   ├── ml/           # Isolation Forest & hybrid sensor fusion models
│   │   │   ├── models/       # 17 SQLAlchemy database entities
│   │   │   ├── priority/     # Community impact prioritization engine
│   │   │   ├── schemas/      # Pydantic v2 validation schemas
│   │   │   ├── services/     # Audio storage providers (local / S3-ready)
│   │   │   └── vibration/    # Accelerometer gravity detrending & FFT pipeline
│   │   └── requirements.txt  # Python 3.10+ dependencies
│   └── web/                  # Next.js 15 App Router frontend
│       ├── app/              # 11 routes with neumorphic UI styling
│       ├── components/       # Waveform, Spectrogram, Vibration traces, 3D Orb
│       ├── lib/              # Types, API service client, IndexedDB offline queue
│       └── package.json      # React 19, TypeScript, Tailwind, Vitest
├── docs/                     # Full technical documentation ecosystem
├── infrastructure/           # Docker Compose (PostgreSQL, FastAPI, storage)
├── scripts/                  # Seed demo data, lifecycle verification, presentation updater
└── tests/                    # Pytest backend tests and Vitest frontend component tests
```
