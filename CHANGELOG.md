# Changelog

All notable changes to **SVARAFLOW** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.3.0] - 2026-11-25 - Round 3 Final Competition MVP & Hybrid Sensing Upgrade

### Added
- **Dual Accelerometer Vibration Processing Pipeline (`app/vibration/pipeline.py`):**
  - High-frequency detrending, static gravity subtraction, RMS calculation per axis ($X, Y, Z, \text{Magnitude}$).
  - Peak acceleration, Crest Factor, Kurtosis calculation for mechanical shock and bearing distress.
  - Frequency-domain Fast Fourier Transform (FFT) spectrum extraction and dominant harmonic peak detection.
  - Vibration signal quality gates: sampling rate evaluation, sample count check, jitter analysis, clipping ratio, and zero-motion detection.
- **Hybrid Sensor Fusion Anomaly Engine (`app/ml/hybrid.py`):**
  - Fusion of audio Isolation Forest Z-scores and accelerometer vibration deviation metrics.
  - Multi-modality fallback: Graceful degradation to `AUDIO_ONLY` or `VIBRATION_ONLY` with explicit confidence indicators.
  - Top contributing feature attribution explaining acoustic and vibration behavioral shifts.
- **Vibration Database Schemas & Migrations (`app/models/models.py`):**
  - Added `VibrationRecording`, `VibrationQualityReport`, and `ExtractedVibrationFeature` models.
  - Extended `BaselineVersion` with `vibration_feature_mean`, `vibration_feature_std`, and `device_model`.
  - Extended `AnomalyEvent` with `audio_anomaly_score`, `vibration_anomaly_score`, `fusion_method`, and `modality_status`.
- **Frontend Real-time Accelerometer Capture & Visualizer:**
  - Live `DeviceMotionEvent` listener in `apps/web/app/record/page.tsx` with instantaneous X/Y/Z telemetry meters and sampling rate tracking.
  - Added `VibrationWaveformViewer` (interactive multi-axis time series) and `VibrationFFTViewer` (harmonic spectrum with peak detection) in `apps/web/components/WaveformAndSpectrogram.tsx`.
  - Integrated dual-modality tabs and before-and-after vibration traces in `apps/web/app/inspections/[id]/page.tsx` and `apps/web/app/work-orders/[id]/page.tsx`.
  - Added Casing Contact & High-Voltage Electrical Safety Protocol banners to the recording UI.
- **Offline Queue Vibration Payload Serialization:**
  - Enhanced IndexedDB queue (`svaraflow_offline_db`) in `apps/web/lib/offlineQueue.ts` to buffer raw accelerometer motion samples alongside audio blobs for seamless offline synchronization.

---

## [0.2.0] - 2026-11-25 - Soft-Neumorphic UI Transformation & Offline PWA

### Added
- Integrated approved soft-neumorphic design system inspired by `svaraflow_dashboard.html` (`#e9eef5`, dual box-shadow elevation, deep navy typography `#1d2b40`, and accessible mint/amber/coral status pills).
- Procedural 3D Acoustic Orb canvas component (`AcousticOrb3D.tsx`) reacting dynamically to pump anomalies and audio playback.
- Complete 11-page responsive Next.js 15 App Router web client covering Overview Dashboard, Pump Assets, Inspections, Priority Queue, Work Orders, and Analytics.
- Client-side IndexedDB offline capture queue with automatic retry exponential backoff.

---

## [0.1.0] - 2026-11-24 - Initial MVP Backend & Acoustic Signal Pipeline

### Added
- FastAPI backend architecture with role-based access control (Admin, Lead, Operator, Technician).
- Librosa-based acoustic preprocessing (mono conversion, 22.05 kHz resampling, 35 Hz high-pass Butterworth filter).
- 38-dimensional acoustic feature extraction: Log-Mel spectrogram, MFCCs 1–13, spectral centroid, spectral bandwidth, roll-off, zero-crossing rate, RMS energy.
- 6-point acoustic quality assessment: duration check, SNR estimation, clipping ratio, silence ratio, ambient noise floor.
- Per-pump unsupervised Isolation Forest anomaly screening against approved acoustic baselines.
- Jal Jeevan Mission (JJM) 5-factor community-impact maintenance prioritization engine.
