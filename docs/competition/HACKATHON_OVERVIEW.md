# Hackathon Overview & Evaluation Criteria — SVARAFLOW

## Competition Dossier: Prasunex Innovathon 2026 | Round 3

- **Team Name**: FOXGLITCH
- **Project Title**: SVARAFLOW
- **Track**: AI/ML + Smart Infrastructure + Predictive Maintenance Support
- **Submission Stage**: Round 3 (National Finals — Working MVP Implementation)

---

## 1. The Prasunex Innovathon Challenge

The **Prasunex Innovathon 2026** challenges interdisciplinary engineering teams to develop transformative, production-grade solutions addressing critical real-world infrastructure and community resilience bottlenecks.

### Thematic Focus: AI/ML & Smart Infrastructure
Public drinking water infrastructure in developing and peri-urban regions faces chronic operational vulnerabilities. While modern smart cities deploy extensive telemetry, rural community water schemes lack the capital budgets for specialized monitoring sensors, resulting in prolonged water outages, economic disruption, and public health risks.

The competition specifically prioritizes solutions that demonstrate:
1. **Practical Deployability**: Realistic implementation within current operational and financial constraints.
2. **Technological Rigor**: Solid software architecture, reliable data processing, and responsible AI/ML methodologies.
3. **Societal Impact**: Measurable improvements in public service delivery and community resilience.
4. **Execution Quality**: Fully functioning working software rather than static mockups or speculative pitch decks.

---

## 2. Competition Round Progression

```mermaid
flowchart LR
    R1["Round 1: Ideation & Feasibility<br/>(Literature Review & Theoretical Model)"] --> R2["Round 2: Prototype Validation<br/>(Core Acoustic Pipeline & ML Benchmark)"]
    R2 --> R3["Round 3: National Finals<br/>(Full-Stack Production MVP & Field Verification)"]
```

### Round 1 — Ideation & Theoretical Foundation
- Submitted comprehensive problem analysis on rural pump breakdown cycles under the Jal Jeevan Mission.
- Proposed the core concept: leveraging commodity smartphone microphones for acoustic anomaly detection.
- Qualified in the top percentile of national applicants.

### Round 2 — Prototype & Scientific Benchmarking
- Built the initial proof-of-concept backend in FastAPI.
- Validated Librosa feature extraction on synthetic and open-source industrial motor audio benchmarks.
- Developed the Asset-Specific Baseline framework to resolve environmental acoustic divergence.
- Qualified for the Round 3 National Finals.

### Round 3 — Production-Grade Working MVP (Current Stage)
- Full end-to-end implementation across frontend and backend.
- Converted approved neumorphic design into a responsive Next.js 15 App Router web application.
- Added dual-modality sensor fusion combining audio and smartphone accelerometer vibration.
- Built the socially-aware 5-factor maintenance prioritization algorithm.
- Implemented the closed-loop post-repair verification gate and offline IndexedDB queue.
- Delivered 100% passing automated test suites (Pytest + Vitest) and a 70+ document technical knowledge base.

---

## 3. Official Evaluation Criteria & SVARAFLOW Alignment

| Evaluation Criterion | Weight | Required Standard | SVARAFLOW Demonstrated Evidence |
| :--- | :---: | :--- | :--- |
| **1. Innovation & Novelty** | 20% | Unique approach; non-obvious engineering solutions; high differentiation. | **Zero-retrofit smartphone dual sensing** (mic + accelerometer); asset-specific acoustic baselines; non-diagnostic ethical screening. |
| **2. Technical Architecture & Engineering Rigor** | 25% | Clean, scalable code; production-grade design patterns; robust data models. | **FastAPI + Next.js 15 App Router**; 17 relational database models; Librosa 38-feature extraction + SciPy vibration Welch PSD; 100% passing unit & integration test suites. |
| **3. AI/ML Scientific Honesty & Performance** | 20% | Appropriate ML selection; sound validation; no AI hallucination. | **Unsupervised Isolation Forest + Sensor Fusion**; upstream SNR/clipping quality gates; clear non-diagnostic boundaries leaving mechanical inspection to technicians. |
| **4. Societal Impact & Practical Viability** | 20% | Addresses real human hardship; zero or minimal capital expenditure. | **Socially-Aware Prioritization** weighted by households served and backup water buffer; zero-cost hardware deployment on existing smartphones. |
| **5. Completeness & Execution Quality** | 15% | Fully functional MVP; polished UI/UX; comprehensive documentation. | **11 fully responsive routes**; real-time 3D Acoustic Orb; offline IndexedDB synchronization; post-repair verification; 70+ markdown documentation files. |

---

## 4. Team FOXGLITCH Declaration of Originality

Team FOXGLITCH hereby certifies that all source code, database architectures, signal processing pipelines, machine learning models, and documentation files within the SVARAFLOW repository are original implementations developed specifically for the Prasunex Innovathon 2026. All external dependencies (FastAPI, Next.js, Librosa, SciPy, WaveSurfer.js, Three.js) are industry-standard open-source libraries properly attributed under their respective permissive licenses.
