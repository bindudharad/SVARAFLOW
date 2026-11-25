# Project Scope & Product Boundaries — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  
**Source of Information:** Architecture Documentation, System Implementation  

---

## 1. In-Scope Capabilities (Implemented & Verified in MVP)

The following capabilities are completely implemented, verified via automated tests, and operational in the current MVP build:

```mermaid
graph LR
    subgraph InScope [IN-SCOPE & VERIFIED]
        A1[Smartphone Dual-Modality Capture]
        A2[Audio & Vibration Quality Gates]
        A3[38 Librosa + 12 FFT Feature Engines]
        A4[Asset-Specific Baseline Models]
        A5[Hybrid Anomaly Screening Isolation Forest]
        A6[5-Factor Community Priority Queue]
        A7[Work Order Lifecycle & Tracking]
        A8[Ground-Truth Technician Logs]
        A9[Post-Repair Spectral Verification]
        A10[Offline IndexedDB Synchronization]
        A11[RBAC Security 4 User Roles]
    end
```

### Detailed In-Scope Deliverables
1. **Frontend Experience:** Neumorphic Next.js 15 interface (11 interactive routes) matching the approved visual prototype (`svaraflow_dashboard.html`).
2. **Audio Signal Processing:** Automatic 22.05 kHz resampling, clipping and silence detection, SNR calculation, 38 Librosa feature extraction, downsampled waveforms, and Log-Mel spectrogram matrices.
3. **Vibration Signal Processing:** Browser accelerometer capture (`DeviceMotionEvent`), static gravity DC detrending, 3-axis RMS, peak acceleration, crest factor, kurtosis, and FFT power spectrum up to 100 Hz.
4. **Machine Learning:** Unsupervised Isolation Forest trained on asset-specific baseline feature vectors, combined with vibration z-score anomaly scoring.
5. **Community Triage:** Multi-criteria weighted priority algorithm accounting for anomaly severity, household dependency count, backup storage deficit, repeat issue frequency, and technician context.
6. **Maintenance Closing Loop:** Structured work order lifecycle requiring technician physical observations, confirmed root cause, work performed, and post-repair Before/After verification before closure.
7. **Offline Capability:** IndexedDB queue storing audio blobs and vibration arrays with idempotency keys and background synchronization.

---

## 2. Out-of-Scope Capabilities (Explicit Exclusions)

To preserve scientific rigor and engineering honesty, the following functions are **explicitly out of scope** for SVARAFLOW:

| Out-of-Scope Function | Reason for Exclusion | Alternative / Proper Protocol |
|---|---|---|
| **Autonomous Mechanical Fault Diagnosis** | Statistical anomaly screening can detect that a pump sounds abnormal; it cannot definitively prove whether the fault is bearing race fatigue, impeller cavitation, or loose base bolts without physical inspection. | Dispatches certified technician for physical diagnostic inspection. |
| **Water Potability / Quality Testing** | SVARAFLOW monitors the electro-mechanical health of the pump asset, not the biological or chemical safety of the water. | Certified laboratory water testing (pH, TDS, E. coli assays). |
| **Direct SCADA / PLC Hardware Interfacing** | Most community water pumps in peri-urban and rural areas have no PLCs, SCADA networks, or digital interfaces. | Non-invasive smartphone sensing via routine operator visits. |
| **High-Voltage Electrical Testing** | Smartphones cannot measure phase angle, line voltage drop, or insulation resistance without severe electrocution hazard. | Certified electricians using calibrated multimeters and megohmmeter insulation testers. |
| **Submersible Deep-Well In-Well Acoustic Monitoring** | Requires permanent submersible hydrophones submerged 100m underground; cost-prohibitive and impractical for routine smartphone capture. | External surface discharge head and riser pipe acoustic/vibration screening. |

---

## 3. Assumptions & Dependencies

1. **Hardware Assumptions:** Technicians possess commercial Android or iOS smartphones equipped with functional MEMS microphones and 3-axis accelerometers.
2. **Capture Protocol Adherence:** Operators adhere to the 1.0m acoustic distance and the flat-contact bearing housing placement guidelines.
3. **Baseline Integrity:** The initial 5 baseline recordings must be captured when the pump is operating under verified healthy conditions.
4. **Network Assumptions:** The system functions entirely offline in the field and syncs when connectivity is available (Wi-Fi or cellular).
