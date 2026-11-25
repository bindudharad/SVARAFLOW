# Technical Innovation & Novelty — SVARAFLOW

## Competition Dossier: Prasunex Innovathon 2026 | Team FOXGLITCH

This document details the distinct technical, algorithmic, and architectural innovations that differentiate **SVARAFLOW** from existing commercial vibration systems, academic research projects, and traditional predictive maintenance platforms.

---

## 1. Summary of Core Innovations

| Innovation Area | Conventional Approach | SVARAFLOW Technical Novelty | Competitive Advantage |
| :--- | :--- | :--- | :--- |
| **1. Sensor Hardware Architecture** | Dedicated piezoelectric accelerometers & wireless telemetry gateways (\$1,000+). | **Zero-Retrofit Smartphone Dual Sensing** (Browser MediaRecorder + DeviceMotionEvent). | **Zero capital expenditure**; instantly scalable across hundreds of thousands of rural pumps. |
| **2. Acoustic Envelope Modeling** | Global multi-class classifiers attempting universal motor fault categorization. | **Asset-Specific Acoustic Baselines** with rolling statistical drift tracking. | Eliminates cross-environmental acoustic divergence and reverberation false positives. |
| **3. Machine Learning Paradigm** | Black-box supervised deep learning claiming automated fault diagnoses. | **Unsupervised Hybrid Anomaly Screening** (Isolation Forest + Vibration Z-Scores). | Operates without scarce labeled failure data; strictly adheres to non-diagnostic engineering ethics. |
| **4. Maintenance Triage Engine** | First-In First-Out (FIFO) or technical severity alone. | **Socially-Aware 5-Factor Community Prioritization Engine**. | Factors households served and backup water deficit, protecting vulnerable populations. |
| **5. Operational Verification** | Administrative checkbox sign-offs without physical proof of repair. | **Closed-Loop Post-Repair Acoustic Verification Gate**. | Enforces quantitative acoustic recovery ($\Delta \ge 50\%$) before work orders can close. |
| **6. Field Network Resilience** | Cloud-dependent systems that freeze when offline in remote valleys. | **Client-Side IndexedDB Offline Queue with Background Reconciliation**. | 100% field operational continuity in zero-cellular environments. |

---

## 2. In-Depth Technical Novelty Analysis

### 2.1 Zero-Retrofit Dual-Modality Sensing in the Browser
Most smart infrastructure solutions require purchasing, mounting, and wiring physical IoT boxes onto pump casings. In community borewells, these boxes are stolen, destroyed by monsoons, or left unserviced when backup batteries die.

**SVARAFLOW's Innovation**:
- Implements direct hardware sensor ingestion inside a standard Progressive Web Application (PWA).
- Leverages the browser `navigator.mediaDevices.getUserMedia` for 16-bit 44.1/48 kHz acoustic ingestion.
- Simultaneously captures low-frequency structural vibration (1–100 Hz) via the W3C `DeviceMotionEvent` API when the phone is held against the pump motor mount.
- Eliminates native mobile app installation barriers and works across diverse Android and iOS devices.

```mermaid
flowchart TD
    Phone["Commodity Smartphone"]
    Mic["Microphone Hardware<br/>(Acoustic: 20 Hz – 20 kHz)"]
    Acc["3-Axis MEMS Accelerometer<br/>(Vibration: 1 – 100 Hz)"]
    Browser["PWA Browser Runtime<br/>(W3C Web APIs)"]
    
    Phone --> Mic
    Phone --> Acc
    Mic -->|getUserMedia| Browser
    Acc -->|DeviceMotionEvent| Browser
    Browser -->|Encrypted Payload / Offline IndexedDB| Backend["FastAPI Hybrid Pipeline"]
```

---

### 2.2 Asset-Specific Acoustic Baselines
A standard academic pitfall in acoustic condition monitoring is assuming that a "bearing fault" sounds identical across all motors. In reality:
- A 7.5 HP pump operating in a stone-walled pump house has massive 300–800 Hz reverberation peaks.
- The identical 7.5 HP pump installed on an open steel frame has an acoustic profile dominated by ambient wind and high-frequency valve hiss.

**SVARAFLOW's Innovation**:
- Abandons universal classifiers.
- Treats each pump as an isolated acoustic entity.
- During calibration (3–5 initial recordings), SVARAFLOW constructs an individual multi-dimensional baseline envelope:
  $$\mathbf{\mu}_A = \frac{1}{N}\sum_{i=1}^N \mathbf{x}_i, \quad \mathbf{\Sigma}_A = \frac{1}{N-1}\sum_{i=1}^N (\mathbf{x}_i - \mathbf{\mu}_A)(\mathbf{x}_i - \mathbf{\mu}_A)^T$$
- Subsequent inspections evaluate the statistical divergence from this specific pump's baseline. A change in sound is only flagged if it represents a deviation from *its own historical acoustic profile*.

---

### 2.3 Upstream Quality Assurance Gate & Dynamic Fallback
Consumer smartphone recordings can suffer from clipped audio, pocket rustle, or background street noise. Passing corrupted audio to machine learning models generates false alarms.

**SVARAFLOW's Innovation**:
- Implements a rigorous upstream quality screening gate:
  - Rejects clipped audio ($> 1.0\%$ samples at saturation threshold).
  - Rejects low-energy silence ($RMS < 0.002$).
  - Rejects poor signal-to-noise ratio ($SNR < 10\text{ dB}$).
  - Verifies accelerometer contact stability via variance thresholds.
- **Dynamic Graceful Fallback**: If an operator records audio without pressing the phone against the casing (no accelerometer motion detected), the system does not fail or fabricate vibration data. It dynamically falls back to `AUDIO_ONLY` mode, transparently annotating the telemetry metadata.

---

### 2.4 Socially-Aware 5-Factor Maintenance Prioritization
In public municipal management, maintenance vans and technicians are severely constrained. An anomaly score alone does not indicate where technicians should drive first.

**SVARAFLOW's Innovation**:
The triage engine calculates maintenance urgency by balancing mechanical anomaly severity with human vulnerability:
$$\text{Priority Score} = w_1 S_{\text{anomaly}} + w_2 S_{\text{households}} + w_3 S_{\text{buffer\_deficit}} + w_4 S_{\text{trend}} + w_5 S_{\text{tech\_flags}}$$
- **Social Weighting**: An anomaly on a pump supplying 1,200 households with zero backup storage generates an immediate top-tier priority score of 90+, while an anomaly on a secondary pump with a 3-day overhead storage tank scores 45, enabling rational, life-saving triage decisions.

---

### 2.5 Closed-Loop Post-Repair Acoustic Verification Gate
In public works maintenance, work orders are routinely closed administratively without physical verification that the repair was successful. This leads to premature secondary failures and repeat breakdowns.

**SVARAFLOW's Innovation**:
- Introduces an immutable digital gate: a work order cannot be moved to `VERIFIED` status without a mandatory post-repair recording.
- The system automatically evaluates the acoustic delta:
  $$\Delta_{\text{recovery}} = \frac{Score_{\text{pre}} - Score_{\text{post}}}{Score_{\text{pre}}} \times 100\%$$
- If $\Delta_{\text{recovery}} \ge 50\%$ and the post-repair anomaly score is below warning thresholds, the work order is verified and closed, and the pump's acoustic baseline is calibrated to the restored state. If the acoustic profile remains abnormal, the closure is blocked, and the ticket is re-flagged.
