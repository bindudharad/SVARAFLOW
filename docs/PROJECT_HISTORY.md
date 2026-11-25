# Project History & Evolution — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  
**Source of Information:** Git commit history, development logs, competition submissions  

---

## 1. Project Genesis & Motivation

SVARAFLOW was conceived during the **Prasunex Innovathon 2026** competition under the AI/ML & Smart Infrastructure track. Team FOXGLITCH observed that water utility networks in developing countries and peri-urban regions suffer from systemic infrastructure blind spots:
- Public borewells and rural transfer pumps serve hundreds of vulnerable households.
- Telemetry sensors, SCADA networks, and vibration data-loggers are cost-prohibitive ($1,500+ per pump install plus cellular data charges).
- Most community pumps operate under **reactive maintenance**: technicians are dispatched only after a catastrophic motor burnout, broken impeller, or bearing seizure has halted water flow for multiple days.
- Technicians and field workers regularly carry smartphones, but these devices were used purely for voice communication and WhatsApp photos of broken equipment.

The central research hypothesis:
> *"Can commercial smartphone sensors (microphones and built-in accelerometers), combined with asset-specific baseline profiling and unsupervised anomaly detection, deliver early screening alerts comparable to entry-level industrial monitoring systems at near-zero hardware cost?"*

---

## 2. Chronological Milestones

```mermaid
timeline
    title SVARAFLOW Development Journey
    Round 1 (Conceptual Design) : Problem formulation : Literature survey : Acoustic signature research
    Round 2 (Architecture & Prototype) : FastAPI backend : Librosa pipeline : Isolation Forest baseline : Initial Web UI
    Round 3 (Master MVP Build) : Neumorphic UI design system : Accelerometer vibration pipeline : Hybrid sensor fusion : Offline IndexedDB queue : Automated verification
```

### Phase 1: Round 1 — Literature Review & Concept Formulation (Early Nov 2026)
- **Activity:** Conducted domain analysis on water pump failure modes (bearing distress, impeller cavitation, hydraulic unbalance, loose mounting).
- **Finding:** A generic acoustic model fails across diverse pump installations because ambient acoustics, room reverberation, and mounting resonance vary dramatically.
- **Architectural Decision:** Adopted an **asset-specific baseline paradigm**—each pump is calibrated against its own approved baseline rather than a universal classifier.

### Phase 2: Round 2 — Prototype Architecture & Acoustic Core (15–20 Nov 2026)
- **Activity:** Developed the Python audio processing pipeline (`librosa`, `soundfile`, `numpy`) and FastAPI service.
- **Key Modules Built:**
  - Standardized audio normalization: 22,050 Hz mono resampling, silence removal, RMS/peak clipping detection.
  - 38-dimensional feature vector extraction.
  - Scikit-learn Isolation Forest model training per pump asset.
  - 5-factor community-impact priority scoring engine.
- **Milestone Outcome:** Successfully submitted Round 2 presentation (`FOXGLITCH_SVARAFLOW_PRASUNEX_Round2_Submission_Professional_v2.pptx`).

### Phase 3: Round 3 — Neumorphic UI, Vibration Sensing & Complete 100% MVP (21–25 Nov 2026)
- **Approved UI Redesign:** Received approved neumorphic design prototype (`svaraflow_dashboard.html`).
- **Frontend Modernization:** Rebuilt Next.js 15 App Router frontend with complete soft-neumorphic styling tokens, 3D pointer-tilt Parallax Acoustic Orb, WaveSurfer waveform player, and Log-Mel spectrogram renderer.
- **Hybrid Modality Upgrade:** Added smartphone 3-axis accelerometer capture (`DeviceMotionEvent`), DC gravity detrending, and FFT vibration spectrum analysis.
- **Offline Reliability:** Built IndexedDB offline queue with automatic background synchronization and idempotency keys.
- **Closed-Loop Workflow:** Implemented work order lifecycle with pre-repair vs. post-repair spectral evidence comparison.
- **Quality Assurance:** Reached 100% test pass rate across 12 Pytest backend tests and 7 Vitest frontend tests.

---

## 3. Key Architectural Shifts

| Initial Conception | Evolution During Build | Final Production Architecture |
|---|---|---|
| Supervised multi-class fault classifier (attempting to classify bearing vs. cavitation). | Recognized severe lack of labeled failure audio in community pumps. | **Unsupervised Isolation Forest + z-score screening** against approved individual baselines. |
| Audio-only capture. | Susceptible to loud ambient environmental noise (passing tractors, generators). | **Hybrid Sensor Fusion:** Synchronized microphone acoustic + 3-axis casing accelerometer vibration. |
| Online-only web forms. | Field pumps located in rural valleys with intermittent or zero cellular connectivity. | **Offline-first PWA architecture** with IndexedDB recording queue and idempotency keys. |
| Automatic ticket closure based solely on paperwork. | Lack of verification led to repeat failures within 48 hours of technician visits. | **Empirical post-repair acoustic verification**: requires before/after spectral comparison to close work order. |
