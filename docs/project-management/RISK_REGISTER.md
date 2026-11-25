# Risk Register — SVARAFLOW

This document outlines the comprehensive risk register for the **SVARAFLOW** platform, identifying technical, operational, environmental, and algorithmic risks, along with their probability, impact, severity ratings, and implemented mitigation strategies.

---

## 1. Risk Evaluation Matrix

Risks are categorized across four operational domains:
1. **Signal Ingestion & Hardware Variability (HW)**
2. **Algorithmic & AI/ML Reliability (ML)**
3. **Field Operational & Network Connectivity (OPS)**
4. **Data Security & Public Infrastructure Compliance (SEC)**

### Severity Scale:
- **Low (1–4)**: Minor impact, managed through standard logging and user guidance.
- **Medium (5–9)**: Moderate impact, managed through algorithmic fallbacks and automatic quality gates.
- **High (10–16)**: Significant operational risk, mitigated through structural architecture designs.
- **Critical (20–25)**: Threat to system viability, mitigated through mandatory architectural safeguards.

---

## 2. Master Risk Table

| ID | Domain | Risk Description | Prob (1–5) | Impact (1–5) | Score | Mitigation Strategy & Implemented Safeguards |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R-01** | HW | **Smartphone Microphone Variability**: Frequency response differences between low-end Android phones and high-end devices distort acoustic features. | 4 | 3 | **12** | **Relative Spectral Features & Asset Baselines**: System uses normalized MFCCs, Spectral Contrast, and compares a phone's recordings against an asset baseline rather than absolute SPL. Device model is tagged in metadata. |
| **R-02** | HW | **Handheld Contact Inconsistency**: Operator holds phone loosely or moves during accelerometer vibration capture, injecting motion artifacts. | 4 | 4 | **16** | **Vibration Quality Check & Gravity Detrending**: High-pass filter ($f_c = 1.0\text{ Hz}$) removes slow hand drift; variance threshold ($< 0.005$) checks for zero-contact or excessive hand tremors. |
| **R-03** | HW | **Environmental Airborne Noise**: Heavy rain on tin pump-house roofs, passing tractors, or nearby barking dogs pollute audio recordings. | 4 | 3 | **12** | **Audio Quality Gate & Sensor Fusion**: Strict SNR checking ($SNR \ge 10\text{ dB}$); automatic rejection of noisy clips; fallback reliance on contact vibration data when acoustic SNR is borderline. |
| **R-04** | ML | **Baseline Contamination during Calibration**: Operator records initial baseline while pump is already degraded or failing. | 3 | 4 | **12** | **Calibration Anomaly Check & Supervisor Sign-Off**: The baseline engine validates that the initial 3–5 calibration recordings exhibit statistical stability before establishing baseline locked status. |
| **R-05** | ML | **Seasonal Acoustic Drift**: Water table drops or temperature changes cause natural pump sound variation over months. | 3 | 3 | **9** | **Slow-Moving Exponential Baseline Update**: Rolling Welford baseline allows minor gradual acoustic adaptation ($\alpha = 0.05$) while flagging sharp step-function anomaly deviations. |
| **R-06** | ML | **Over-Reliance / Misdiagnosis Expectation**: Users assume SVARAFLOW diagnoses specific internal mechanical parts automatically. | 4 | 4 | **16** | **Strict Non-Diagnostic Disclaimer**: UI prominently highlights: *"Acoustic anomaly screening only. Physical inspection by qualified technician required."* Prevents blind ordering of replacement components. |
| **R-07** | OPS | **Zero Cellular Connectivity in Remote Borewells**: Inability to connect to backend during field inspection rounds. | 5 | 4 | **20** | **IndexedDB Offline Queue & PWA Storage**: Full offline recording capability; stores up to 50 inspections locally; automatic background synchronization with retry backoff when online. |
| **R-08** | OPS | **Technician Work Order Falsification**: Technicians mark work orders closed without performing physical repairs. | 4 | 4 | **16** | **Mandatory Post-Repair Acoustic Verification Gate**: Work order cannot transition to `VERIFIED` without a post-repair audio recording demonstrating $\ge 50\%$ anomaly delta reduction. |
| **R-09** | OPS | **Incorrect Demographic Data**: Erroneous household or backup water data skews the priority triage queue. | 3 | 3 | **9** | **Role-Based Admin Governance**: Asset metadata can only be edited by authorized District Maintenance Leads or Admins; field operators have read-only access to asset demographics. |
| **R-10** | SEC | **Unauthorized Data Tampering or API Interception**: Malicious actors alter asset status or forge work order logs. | 2 | 4 | **8** | **JWT Bearer Authentication & Immutable Audit Logs**: All API endpoints require role-checked JWT tokens; every asset state change, work order transition, and verification is written to an immutable `audit_logs` table. |

---

## 3. Contingency Protocols

### Protocol A: Extreme Acoustic Pollution Detected
When an audio recording fails the quality gate due to excessive background noise ($SNR < 10\text{ dB}$):
1. The recording is marked `REJECTED_QUALITY` in the database.
2. The UI immediately prompts the operator: *"Excessive background noise detected ($SNR: X\text{ dB}$). Please wait for intermittent noise to pass, ensure phone microphone points directly at the pump casing from 0.5m, and record again."*
3. If structural vibration was captured simultaneously and passes contact quality checks, the system provides a preliminary vibration-only alert but marks the inspection as incomplete until a clean acoustic sample is submitted.

### Protocol B: Rapid Catastrophic Baseline Divergence
If an inspection yields an anomaly score $> 0.90$ with severe high-frequency acoustic screaming:
1. The system bypasses routine batch triage and immediately elevates the asset to `CRITICAL_URGENT`.
2. A high-priority banner is broadcast to the Maintenance Lead dashboard.
3. An automated draft work order is prepared with pre-filled priority metrics for one-click dispatch.
