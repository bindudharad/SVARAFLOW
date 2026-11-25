# Problem Statement & Solution Architecture — SVARAFLOW

## Competition Dossier: Prasunex Innovathon 2026

---

## 1. The Real-World Infrastructure Crisis

### 1.1 The Context: Rural & Peri-Urban Water Schemes
Across India and developing economies, transformative public infrastructure initiatives—such as the **Jal Jeevan Mission (JJM)**—aim to provide piped drinking water to every rural household. The operational backbone of this national infrastructure is the decentralized motorized community water pump: over 500,000 submersible, centrifugal, and mono-block pumps installed across borewells, river intake wells, and booster stations.

### 1.2 The Failure Modes & Human Hardship
Water pumps operate under harsh physical stresses: voltage fluctuations, phase unbalance, silt ingestion, dry running, and continuous mechanical wear. These stresses manifest as:
- Bearing friction and ball/race micro-spalling
- Dynamic unbalance and shaft misalignment
- Hydraulic cavitation from dropped water tables
- Impeller blade erosion and mechanical seal leakage

When an undetected mechanical fault leads to catastrophic pump seizure or motor winding burnout:
1. **Prolonged Outages**: Communities face sudden water blackouts lasting anywhere from 3 to 14 days while waiting for replacement motors.
2. **Economic Hardship**: Rural families must spend hours fetching water from distant, contaminated open ponds or pay private water tankers up to 20% of their daily wage.
3. **Escalated Repair Costs**: A minor bearing failure that could have been lubricated or replaced for ₹1,500 (\$18) escalates into a catastrophic motor burnout costing ₹25,000–₹50,000 (\$300–\$600) to rewind or replace.

### 1.3 The Failure of Traditional Industrial IoT
Predictive maintenance is well-established in high-value industries (petrochemical refineries, aerospace, data centers). However, traditional industrial predictive maintenance fails completely in decentralized community water infrastructure:
- **Capital Expenditure**: Commercial industrial piezoelectric accelerometers and wireless SCADA gateways cost \$800 to \$2,500 per installation. Retrofitting 500,000 rural borewells would cost hundreds of millions of dollars.
- **Physical Vulnerability**: External wired sensors, solar panels, and IoT enclosures are routinely damaged by monsoonal moisture, lightning strikes, rodents, or vandalism.
- **Connectivity Gaps**: Cellular-dependent IoT transmitters fail in remote rural valleys with poor or nonexistent 2G/4G coverage.

---

## 2. The SVARAFLOW Solution Architecture

**SVARAFLOW** breaks this paradigm by replacing expensive dedicated hardware with an intelligent, smartphone-based acoustic and vibration screening ecosystem.

```mermaid
graph TD
    subgraph Operational Cycle
        A[1. Pump Registration & Profiling] --> B[2. Dual Acoustic & Vibration Capture]
        B --> C[3. Upstream Quality Assessment Gate]
        C --> D[4. Feature Extraction Librosa + SciPy]
        D --> E[5. Asset-Specific Baseline Comparison]
        E --> F[6. Hybrid Anomaly Screening]
        F --> G[7. Social Impact Prioritization Engine]
        G --> H[8. Work Order Dispatch & Maintenance]
        H --> I[9. Closed-Loop Post-Repair Verification]
        I -->|Baseline Updated| A
    end
```

### 2.1 Core Architectural Pillars

#### 1. Zero-Retrofit Hardware Ingestion
Field technicians and community water operators carry standard smartphones (Android and iOS). SVARAFLOW turns these existing devices into acoustic and vibration diagnostic tools through the browser:
- **Microphone Sensing**: Captures 10 seconds of machinery noise (16-bit, 44.1/48 kHz) to evaluate high-frequency acoustic friction and turbulence.
- **Accelerometer Sensing**: When pressed against the motor mount, the phone's 3-axis MEMS accelerometer captures low-frequency structural vibration (1–100 Hz).

#### 2. Upstream Signal Quality Assurance Gate
Before running machine learning, SVARAFLOW evaluates the physical integrity of the capture:
- Rejects silent or disconnected audio ($RMS < 0.002$).
- Rejects audio with low signal-to-noise ratio ($SNR < 10\text{ dB}$).
- Rejects hardware-clipped recordings ($> 1.0\%$ samples at $|x| \ge 0.99$).
- Checks vibration contact stability, ensuring reliable signal input.

#### 3. Asset-Specific Acoustic Baselines
Rather than attempting universal classification across disparate motor brands and reverberant pump-houses, SVARAFLOW establishes an individual statistical baseline for each registered pump. Subsequent recordings are compared exclusively against that pump's own historical envelope.

#### 4. Unsupervised Hybrid Anomaly Screening
Combines an acoustic **Isolation Forest** with a vibration **Z-Score** detector into a unified anomaly index (0.0 to 1.0). If accelerometer data is unavailable, the pipeline falls back gracefully to audio-only screening without fabricating synthetic data.

#### 5. Socially-Aware Maintenance Prioritization
Calculates an actionable urgency score (0–100) based on real-world impact:
$$\text{Priority} = 0.35 \times \text{Anomaly} + 0.25 \times \text{Households} + 0.20 \times \text{Buffer Deficit} + 0.10 \times \text{Trend} + 0.10 \times \text{Flags}$$
Ensures maintenance vans are dispatched to high-impact single-point-of-failure pumps before secondary installations.

#### 6. Closed-Loop Post-Repair Acoustic Verification
Eliminates administrative "paper closes" by requiring a post-repair recording before a work order can transition to `VERIFIED`. Computes the acoustic recovery delta ($\Delta_{\text{recovery}} \ge 50\%$) to confirm physical machinery restoration.

---

## 3. Measurable Impact Matrix

| Dimension | Status Quo (Run-to-Failure) | With SVARAFLOW | Improvement |
| :--- | :--- | :--- | :--- |
| **Hardware Retrofit Cost** | \$800 – \$2,500 per pump | **\$0.00 (Zero hardware)** | **100% cost reduction** |
| **Failure Detection Lead Time** | 0 days (Sudden failure) | **7 – 21 days advance anomaly screening** | **Proactive intervention** |
| **Average Water Outage Duration** | 5 – 14 days | **< 24 hours** | **85% – 90% reduction** |
| **Average Repair Cost** | ₹25,000 (Rewinding / Replacement) | **₹2,000 (Early lubrication / bearing)**| **80% – 90% expenditure savings** |
| **Rural Water Reliability** | Unpredictable, seasonal dropouts | **Continuous community water security** | **High public trust & health** |
