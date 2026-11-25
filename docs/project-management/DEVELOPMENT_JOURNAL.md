# Development Journal — SVARAFLOW

This journal chronicles the engineering evolution of **SVARAFLOW** from initial conceptualization through the competitive rounds of the **Prasunex Innovathon 2026**, capturing major architectural shifts, technical hurdles, breakthrough solutions, and milestone achievements.

---

## 1. Project Chronology Overview

```mermaid
timeline
    title SVARAFLOW Engineering Timeline (Prasunex Innovathon 2026)
    section Round 1: Conception
        Problem Discovery : Field research on rural Jal Jeevan Mission pump failures
        Acoustic Literature Review : Assessment of acoustic emission vs vibration in pumps
        Initial Thesis : Zero-retrofit smartphone acoustic screening
    section Round 2: Prototype
        Core Architecture : FastAPI backend + SQLite + React MVP
        Librosa Feature Extraction : Implementation of 38-dimensional acoustic vectors
        Initial Anomaly Model : One-Class SVM and Isolation Forest benchmarks
        Baseline Concept : Establishing asset-specific acoustic envelopes
    section Round 3: Production MVP
        Neumorphic Design Direction : Adoption of tactile neumorphic UI from approved prototype
        Sensor Fusion Upgrade : Integration of smartphone accelerometer vibration capture
        Social Prioritization Engine : Formulation of 5-factor community impact prioritization
        Post-Repair Verification Gate : Implementation of closed-loop repair validation
        Offline Synchronization : IndexedDB queue and background replay worker
        Comprehensive Testing & Docs : 12 Pytest + 7 Vitest suites, 70+ technical docs
```

---

## 2. Granular Development Logs

### 2.1 Round 1 — Discovery, Field Realities, and Conceptualization
- **The Problem in the Field**: In rural and peri-urban water supply schemes across Karnataka and southern India, millions of citizens rely on submersible and centrifugal borewell pumps. When a pump experiences bearing seizure, cavitation, or impeller wear, communities face sudden, unannounced water blackouts lasting days or weeks while waiting for district maintenance vans.
- **The Pitfall of Industrial IoT**: Traditional predictive maintenance relies on permanent wired piezoelectric accelerometers, telemetry boxes, and cloud gateways costing \$800–\$2,500 per installation. For decentralized rural infrastructure, retrofitting tens of thousands of borewells is economically impossible.
- **The Core Hypothesis**: Can regular maintenance line-workers and village operators use an ordinary smartphone microphone to detect abnormal acoustic signatures before catastrophic failure occurs?
- **Scientific Foundation**: Machinery undergoing mechanical breakdown manifests changes in high-frequency acoustic emissions (bearing friction), low-frequency resonance (unbalance/misalignment), and turbulent fluid noise (cavitation). A smartphone microphone, while consumer-grade, has adequate dynamic range (16-bit, 44.1/48 kHz) to capture these acoustic shifts within the 20 Hz – 20 kHz spectrum.

---

### 2.2 Round 2 — Prototype Architecture and Feature Engineering
- **Backend Selection**: Chose **FastAPI** (Python 3.10) for its native asynchronous capabilities, automatic OpenAPI documentation, and direct interoperability with scientific Python libraries (NumPy, SciPy, Librosa, Scikit-Learn).
- **Acoustic Pipeline Development**: Implemented the acoustic extraction pipeline in `apps/api/app/audio/pipeline.py`. Settled on a 38-dimensional feature vector:
  - RMS energy (overall signal amplitude)
  - Zero Crossing Rate (noise vs tonal balance)
  - Spectral Centroid, Bandwidth, Rolloff (frequency distribution shapes)
  - 13 Mel-Frequency Cepstral Coefficients (MFCCs) with Delta derivatives
  - Spectral Contrast (valley vs peak energy across frequency bands)
- **The "Asset-Specific Baseline" Breakthrough**: Early tests showed that general machine learning classifiers trained on generic motor datasets failed catastrophically when applied to real pumps. A 5HP pump in a stone pump-house sounds fundamentally different from a 15HP pump in an open concrete well. We pivoted the core architecture: **SVARAFLOW does not compare Pump A to Pump B; it compares Pump A to Pump A's historical baseline.**
- **Initial Round 2 Demo**: Demonstrated the prototype using synthetic and benchmark audio datasets, winning qualification into the national finals (Round 3).

---

### 2.3 Round 3 — The Final Push: Neumorphic UI, Sensor Fusion, and Full Ecosystem

#### Day 1: Visual Design Integration
- **The Challenge**: The team was provided with an approved visual design specification (`svaraflow_dashboard.html`) featuring a bespoke, tactile **Neumorphic design system** with custom drop shadows, soft concave/convex surfaces, and high-visibility status indicators.
- **Implementation**: Rather than discarding the existing React architecture, we migrated the frontend to **Next.js 15 App Router** and meticulously converted all styling into tailored Tailwind CSS utilities and custom CSS modules.
- **Interactive Visualizers**: Created three specialized visual canvas components:
  1. `AcousticOrb.tsx`: A real-time Three.js/WebGL interactive acoustic sphere that pulsates, deforms, and alters color in response to incoming audio frequencies.
  2. `WaveformViewer.tsx`: Integrated WaveSurfer.js for interactive audio playback, zooming, and temporal scrubbing.
  3. `SpectrogramViewer.tsx`: Built an HTML5 2D Log-Mel spectrogram renderer that maps frequency bands to a viridis heat palette.

#### Day 2: The Vibration Sensor Upgrade (Sensor Fusion)
- **The Observation**: Acoustic monitoring can sometimes be susceptible to external environmental airborne noise (passing tractors, barking dogs, heavy rain on tin roofs).
- **The Innovation**: Modern smartphones contain 3-axis MEMS accelerometers capable of sampling at 50–100 Hz. By physically pressing the smartphone against the pump casing or motor mount during recording, the phone acts as a contact vibration transducer.
- **Implementation**:
  - Implemented the W3C `DeviceMotionEvent` listener in `apps/web/src/app/record/page.tsx` with iOS/Android permission handling.
  - Built the vibration signal pipeline in `apps/api/app/vibration/pipeline.py`: detrending gravity ($9.81\text{ m/s}^2$), computing Welch Power Spectral Density, and extracting 12 kinematic features.
  - Built the `HybridAnomalyDetector` in `apps/api/app/ml/hybrid.py`: 65% acoustic Isolation Forest score + 35% vibration z-score anomaly score, with automated graceful fallback to audio-only if accelerometer data is absent.

#### Day 3: Prioritization Engine and Closed-Loop Verification
- **Triage Reality**: A district water authority might receive 15 anomaly alerts in a single day, but only has two technician vans. Which pump gets repaired first?
- **Social Impact Prioritization**: Created the 5-factor scoring engine:
  $$\text{Priority Score} = 0.35 \times \text{Anomaly} + 0.25 \times \text{Households} + 0.20 \times \text{Buffer Deficit} + 0.10 \times \text{Trend} + 0.10 \times \text{Flags}$$
- **Post-Repair Verification Gate**: Addressed a critical flaw in traditional maintenance software where work orders are marked "Done" on paper without proof of repair. In SVARAFLOW, closing a work order requires an immediate post-repair acoustic recording. The system evaluates the delta anomaly reduction; if the acoustic profile has not returned to normal baseline thresholds, the work order cannot be marked verified.

#### Day 4: Automated Testing, Edge Cases, and Bug Resolution
- Resolved multiple technical hurdles during automated testing:
  - *Bug*: Vitest failed to locate test files outside the web root. *Fix*: Migrated unit tests into `apps/web/__tests__/`.
  - *Bug*: Audio SNR calculation reported warnings on clean sine waves due to stationary noise floor estimation. *Fix*: Refactored SNR thresholding against an absolute ambient RMS baseline ($0.002$).
  - *Bug*: Missing ORM export for `ExtractedVibrationFeature`. *Fix*: Added missing exports in `apps/api/app/models/__init__.py`.
- **Result**: Achieved 100% passing test status (12 Pytest backend tests, 7 Vitest frontend tests, zero TypeScript errors).

#### Day 5: Master Technical Knowledge Base Generation
- Penned 70+ deeply technical, fully interconnected documentation files covering every facet of the system, establishing a permanent operational knowledge base for developers, judges, and future maintainers.
