# Product Features Matrix — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Source Code  
**Last Updated:** 2026-11-25  
**Source of Information:** Frontend Routes, Backend API Endpoints, Model Schemas  

---

## 1. Feature Breakdown by Functional Module

```mermaid
mindmap
  root((SVARAFLOW Features))
    Capture & Quality
      10s Countdown Timer
      Acoustic Quality Gate
      3-Axis Accelerometer
      Casing Safety Banner
      Offline IndexedDB Queue
    Visual Evidence
      WaveSurfer Player
      Log-Mel Spectrogram Canvas
      3-Axis Vibration Traces
      FFT Harmonic Spectrum
      3D Interactive Acoustic Orb
    Intelligence Engine
      Asset-Specific Baselines
      Device Calibration
      Isolation Forest Anomaly
      Vibration Mahalanobis Z-Score
      Explainable Contributors
    Operational Triage
      5-Factor Community Priority
      Prioritized Fleet Queue
      CSV Export
      Dynamic Weight Configuration
    Closed-Loop Maintenance
      Work Order Generation
      Technician Assignment
      Physical Repair Log
      Post-Repair Spectral Verification
      Before/After Delta Metrics
```

---

## 2. Detailed Feature Matrix

### Module 1: Smart Mobile Capture & Quality Gate
- **Interactive 10-Second Countdown:** Guided timer ensuring operator holds smartphone steady for the full measurement window.
- **Microphone Audio Capture:** Captures browser audio stream with automatic fallbacks for WebM/Opus and PCM WAV.
- **Casing Accelerometer Vibration Sensing:** Captures real-time $X, Y, Z$ accelerations via `DeviceMotionEvent` with instantaneous Hz sampling rate display.
- **Safety Isolation Gate Banner:** Persistent high-visibility banner instructing technicians on safe cast-iron bearing casing placement and warning against electrical hazards.
- **Real-Time Quality Assessment:** Instant evaluation of duration, RMS energy, clipping, and silence; clear reject messages guide the operator to re-record immediately.
- **File Upload Fallback:** Supports manual upload of `.wav`, `.mp3`, `.m4a`, `.webm`, `.ogg`, and `.flac` files up to 25 MB.

### Module 2: Visual Evidence & Signal Diagnostics
- **Interactive WaveSurfer Audio Player:** Dual waveform display showing the raw field capture alongside the standardized bandpass-filtered mono waveform.
- **Log-Mel Spectrogram Viewer:** Interactive canvas visualizer plotting 48 frequency bands across 64 temporal frames with custom acoustic colormaps.
- **3-Axis Accelerometer Trace Viewer:** Multi-trace canvas graphing $X$ (Red), $Y$ (Mint), $Z$ (Blue), and resultant magnitude (Purple) with interactive axis toggle buttons.
- **Vibration FFT Power Spectrum Viewer:** Bar chart plotting mechanical frequencies up to 100 Hz, with automatic red-tagging of the dominant mechanical harmonic peak.
- **3D Neumorphic Acoustic Orb:** Real-time Three.js/CSS 3D orbital animation on the dashboard with pointer-tilt parallax reflecting fleet operating stability.

### Module 3: Baseline Intelligence & Sensor Fusion ML
- **Asset-Specific Acoustic Baseline:** Profiles the healthy acoustic spectrum of an individual pump, eliminating false positives caused by acoustic reflections or ambient echoes.
- **Hardware-Specific Baseline Offsets:** Stores phone model metadata (`device_model`) to account for microphone frequency response differences across smartphone brands.
- **Isolation Forest Unsupervised Screening:** Trains an ensemble of isolation trees on approved baseline vectors; scores deviations between 0.00 and 1.00.
- **Vibration Anomaly Mahalanobis Z-Score:** Measures statistical distance between observed casing vibration metrics and the pump's approved vibration profile.
- **Sensor Fusion Engine:** Combines acoustic (65%) and vibration (35%) scores when both sensors pass quality gates, with transparent fallback to `AUDIO_ONLY` when phone is off-casing.
- **Explainable Feature Contribution Cards:** Transparently ranks the top 3 contributing acoustic features and top 2 vibration features with individual z-scores and percentage shifts.

### Module 4: Community-Impact Prioritization Triage
- **5-Factor Weighted Urgency Score:** Calculates a 0–100 priority score factoring anomaly severity, household dependency count, backup storage deficit, repeat issue frequency, and maintenance history.
- **Dynamic Weight Configuration:** Administrators can tune priority weights via UI to adapt to seasonal water shortages or regional drought crises.
- **Priority Queue View:** Ranked list of pump assets requiring inspection, color-coded by urgency level (`HIGH PRIORITY`, `MEDIUM PRIORITY`, `LOW PRIORITY`).
- **CSV Dispatch Export:** One-click export of prioritized inspection lists for offline dispatch meetings and municipal reporting.

### Module 5: Maintenance Workflow & Before-and-After Verification
- **Automated Work Order Creation:** Generates unique tracking codes (e.g., `WO-20261125-63F43`) with prepopulated anomaly evidence and technician instructions.
- **Technician Field Assignment:** Assigns work orders to certified technicians with status tracking (`OPEN`, `ASSIGNED`, `IN PROGRESS`, `REPAIR COMPLETED`, `VERIFIED`).
- **Ground-Truth Physical Repair Log:** Requires technicians to record physical observations, verified root causes, work performed, and parts replaced.
- **Post-Repair Spectral Verification:** Pairs a post-repair inspection against the pre-repair state, rendering side-by-side waveforms, spectrograms, vibration traces, and delta feature differences.
- **Recalibration Flag:** Alerts maintenance leads when an extensive motor rewind or overhaul alters the pump's mechanical signature, prompting a new baseline version.

### Module 6: Offline-First Operation & Enterprise Controls
- **IndexedDB Offline Queue:** Caches captured audio blobs, vibration time-series, and inspection metadata locally on the device when offline.
- **Automatic Background Synchronization:** Automatically flushes queued inspections when network connectivity returns.
- **Idempotent API Transactions:** Client-generated UUID keys prevent duplicate submissions during network retries.
- **Audit Logging:** Logs all administrative actions, baseline approvals, and priority weight changes with timestamps and user identifiers.
