# Architecture Decision Records (ADR) — SVARAFLOW

This document compiles the formal Architecture Decision Records (ADRs) executed during the design and engineering of **SVARAFLOW**. Each record outlines the architectural context, decision taken, evaluated alternatives, and engineering consequences.

---

## Index of Architecture Decision Records

- [ADR-01: Asset-Specific Acoustic Baselines vs. Universal Failure Classifiers](#adr-01-asset-specific-acoustic-baselines-vs-universal-failure-classifiers)
- [ADR-02: Unsupervised Isolation Forest vs. Supervised Deep Learning](#adr-02-unsupervised-isolation-forest-vs-supervised-deep-learning)
- [ADR-03: Smartphone Dual Sensing via Browser MediaRecorder & DeviceMotionEvent](#adr-03-smartphone-dual-sensing-via-browser-mediarecorder--devicemotionevent)
- [ADR-04: Client-Side Offline Queueing via IndexedDB with Optimistic Updates](#adr-04-client-side-offline-queueing-via-indexeddb-with-optimistic-updates)
- [ADR-05: Socially-Aware 5-Factor Maintenance Prioritization Algorithm](#adr-05-socially-aware-5-factor-maintenance-prioritization-algorithm)
- [ADR-06: Closed-Loop Post-Repair Acoustic Verification Gate](#adr-06-closed-loop-post-repair-acoustic-verification-gate)

---

## ADR-01: Asset-Specific Acoustic Baselines vs. Universal Failure Classifiers

### Context
Community water infrastructure encompasses an enormous variety of pump types: submersible multistage pumps, surface centrifugal pumps, mono-block pumps, reciprocating hand-pumps, and solar-powered brushless DC motors. They operate in radically different physical environments—open concrete sumps, reverberant corrugated-iron pump-houses, and deep borehole pipes.

### Decision
SVARAFLOW shall not employ a single, global acoustic classifier that categorizes machinery across installations. Instead, SVARAFLOW treats every registered pump as an autonomous acoustic asset, establishing an **Asset-Specific Acoustic Baseline** calibrated across its initial healthy recording sessions. All subsequent anomaly evaluations compare a pump's current audio signature exclusively against its own historical baseline envelope.

### Evaluated Alternatives
1. *Universal Pre-Trained Audio Neural Network (YAMNet / AudioSpectrogramTransformer)*: High false positive rates due to acoustic mismatch with specific local reverberation environments.
2. *Fixed Acoustic Thresholds (e.g., RMS > X dB)*: Ineffective because pump sizes range from 3 HP to 35 HP, with healthy operating noise varying by over 30 dB.

### Consequences
- **Positive**: Near-zero false positive rates caused by environmental or pump-make differences; robust adaptability across diverse installations.
- **Negative**: Requires a calibration phase of 3–5 initial recordings before high-confidence anomaly screening can activate.

---

## ADR-02: Unsupervised Isolation Forest vs. Supervised Deep Learning

### Context
Industrial predictive maintenance often attempts to train supervised classifiers (e.g., ResNet on Mel-spectrograms) to diagnose specific mechanical failure modes: "bearing outer race fault", "impeller blade broken", or "loose stator coil". However, in community rural water infrastructure, labelled failure datasets are virtually non-existent, and mechanical failures occur over months, making negative sample collection sparse and skewed.

### Decision
SVARAFLOW shall implement an **Unsupervised Anomaly Screening Architecture** utilizing **Isolation Forests** combined with statistical Mahalanobis distance on engineered acoustic features (MFCCs, spectral contrast, spectral rolloff, RMS). The system screens strictly for *acoustic anomalies* and does not claim automated diagnostic classification.

### Evaluated Alternatives
1. *Supervised Multi-Class CNN Classifier*: High risk of hallucinations and misdiagnosis in real-world environments without massive ground-truth training datasets.
2. *Autoencoder Reconstruction Error*: Computationally heavier for edge processing and requires extensive hyperparameter tuning per asset class.

### Consequences
- **Positive**: Operates effectively without labelled failure data; strictly adheres to scientific engineering ethics by screening anomalies rather than making unverified mechanical diagnoses.
- **Negative**: Relies on human technicians to conduct the physical inspection and determine the exact mechanical root cause.

---

## ADR-03: Smartphone Dual Sensing via Browser MediaRecorder & DeviceMotionEvent

### Context
Field technicians and community pump operators already carry consumer smartphones (Android / iOS). While acoustic recording captures airborne sound, background ambient noise (tractors, weather, human chatter) can occasionally obscure subtle machinery noise.

### Decision
SVARAFLOW shall utilize modern W3C Web APIs (`navigator.mediaDevices.getUserMedia` + `window.DeviceMotionEvent`) to enable zero-install dual-modality sensing directly inside a Progressive Web Application (PWA). When pressed against the motor mount, the phone's 3-axis MEMS accelerometer captures low-frequency structural vibration (1–100 Hz), while the microphone captures acoustic frequencies (20 Hz – 20 kHz).

### Evaluated Alternatives
1. *Native Mobile App (React Native / Flutter)*: High distribution friction; requires app store approvals and frequent device updates for village operators.
2. *Acoustic-Only Sensing*: Susceptible to external acoustic noise spikes in unshielded environments.
3. *Dedicated External Hardware Dongle*: Violates the zero-retrofit cost-free mandate of the project.

### Consequences
- **Positive**: Zero installation friction; provides structural vibration validation alongside acoustic screening; zero hardware expenditure.
- **Negative**: Sensor sampling rates vary across smartphone chipsets (50 Hz to 120 Hz); iOS requires explicit user interaction permission to access `DeviceMotionEvent`.

---

## ADR-04: Client-Side Offline Queueing via IndexedDB with Optimistic Updates

### Context
Rural borewell pump sites are frequently situated in remote agricultural valleys with poor, intermittent, or absent 2G/4G cellular connectivity. Field operators must be able to record, inspect, and log pump assets without active internet access.

### Decision
SVARAFLOW shall implement a robust client-side offline queue using **IndexedDB** (`svaraflow-offline-db`). Captured audio blobs, vibration arrays, and inspection metadata are saved locally with UUIDs and marked `pending_sync`. When connectivity is restored, a background sync manager reconciles and uploads queued payloads with retry backoff and idempotency keys.

### Evaluated Alternatives
1. *Local Storage (`localStorage`)*: Storage capacity is limited to ~5MB, which is insufficient for multiple 16-bit WAV audio files.
2. *Block Inspection without Internet*: Unacceptable; field operators would be unable to perform inspections during routine field rounds.

### Consequences
- **Positive**: Full offline capability; zero data loss in remote rural regions; seamless user experience with sync status badges.
- **Negative**: Requires client-side storage management and conflict resolution logic on the backend.

---

## ADR-05: Socially-Aware 5-Factor Maintenance Prioritization Algorithm

### Context
In municipal and district rural water management, maintenance resources (technicians, spare parts, transport vans) are severely constrained. An anomaly score alone does not indicate the urgency of repair; a 10% acoustic anomaly on a single-point-of-failure pump supplying 800 households is far more urgent than a 25% anomaly on an auxiliary pump with a 3-day backup reservoir.

### Decision
SVARAFLOW shall score maintenance urgency using a **Socially-Aware 5-Factor Prioritization Engine**:
$$\text{Priority} = 0.35 \times \text{Anomaly} + 0.25 \times \text{Households} + 0.20 \times \text{Buffer Deficit} + 0.10 \times \text{Trend} + 0.10 \times \text{Flags}$$

### Evaluated Alternatives
1. *Technical Anomaly Severity Alone*: Disregards human hardship, allowing critical community water supplies to fail while repairing low-impact secondary assets.
2. *First-In, First-Out (FIFO) Maintenance Queue*: Inefficient; causes preventable prolonged water supply disruptions in vulnerable communities.

### Consequences
- **Positive**: Maximizes public health and water security impact; provides maintenance supervisors with transparent, defensible triage justification.
- **Negative**: Requires accurate demographic data (households served, storage capacity) during asset onboarding.

---

## ADR-06: Closed-Loop Post-Repair Acoustic Verification Gate

### Context
A common failure mode in public infrastructure maintenance is the "paper close": technicians mark a work order complete without verifying that the physical machinery was actually restored to normal operational tolerances. This leads to premature secondary failures and repeat breakdowns.

### Decision
SVARAFLOW shall enforce a mandatory **Post-Repair Acoustic Verification Gate**. To transition a work order from `IN_PROGRESS` to `VERIFIED` and `CLOSED`, the technician must record a 10-second post-repair audio/vibration sample at the pump. The backend computes the acoustic delta:
$$\Delta_{\text{recovery}} = \frac{Score_{\text{pre}} - Score_{\text{post}}}{Score_{\text{pre}}} \times 100\%$$
The work order is only eligible for closure if $\Delta_{\text{recovery}} \ge 50\%$ and the post-repair anomaly score falls within healthy baseline thresholds.

### Evaluated Alternatives
1. *Manual Status Dropdown Closure*: Allows work orders to be closed without acoustic proof of restoration.
2. *Supervisory Visual Sign-Off*: Impractical for remote borewells scattered across large rural districts.

### Consequences
- **Positive**: Guaranteed accountability; prevents premature pump failure recurrence; establishes an auditable historical record of repair efficacy.
- **Negative**: Requires technicians to spend an extra 60 seconds on-site conducting a verification recording.
