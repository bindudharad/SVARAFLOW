# SVARAFLOW Audio Processing & AI/ML Pipeline

## 1. Audio Preprocessing (`apps/api/app/audio/pipeline.py`)
1. **Decoding**: Reads WAV/FLAC/OGG via `soundfile` and falls back to `pydub` for MP3/M4A/WebM.
2. **Quality Assessment**: Evaluates duration, RMS energy, peak amplitude, clipping ratio, silence ratio, and estimated SNR (10th vs 90th percentile frame RMS). Classifies as `ACCEPTABLE`, `WARNING`, or `REJECTED`.
3. **Standardization**: Converts to mono, resamples to 22,050 Hz, removes DC offset, applies a gentle 35 Hz Butterworth high-pass filter, and normalizes amplitude while preserving the original raw recording separately.
4. **Feature Extraction**: Extracts 38 features (13 MFCC means & stds, spectral centroid, bandwidth, roll-off, ZCR, RMS, spectral flatness) plus Log-Mel spectrogram and waveform summaries.

## 2. Asset-Specific Baseline & Anomaly Screening (`apps/api/app/ml/anomaly.py`)
- Each pump maintains its own `StandardScaler` + `IsolationForest` model trained solely on technician-approved normal recordings (provisional minimum: 5 samples).
- **Safeguards**:
  - Rejected audio returns `REJECTED_AUDIO` with `anomaly_score = None`.
  - Insufficient baseline returns `INSUFFICIENT_DATA` with `anomaly_score = None`.
  - Never names a specific mechanical fault (e.g., bearing wear or seal leak) from an acoustic score alone.
