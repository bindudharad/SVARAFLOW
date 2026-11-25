# Unit Testing Implementation — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Backend Unit Test Modules (`tests/backend/`)

### Module 1: `test_audio_and_ml.py`
- `test_audio_quality_acceptable`: Validates that an 8-second 110 Hz WAV buffer is classified as `ACCEPTABLE`, extracts 38 features, generates 360 waveform points, and 48 Log-Mel spectrogram bands.
- `test_audio_quality_rejects_short`: Verifies that a 1.0-second WAV is rejected.
- `test_audio_quality_rejects_silent`: Verifies that a silent audio buffer ($10^{-4}$ amplitude) is rejected.
- `test_ml_safeguards_insufficient_baseline_and_rejected`: Verifies that un-calibrated baselines and rejected audio return `None` anomaly scores without crashing.
- `test_isolation_forest_baseline_and_screening`: Trains an Isolation Forest on 5 baseline samples and asserts that shifted anomaly audio scores significantly higher than normal inlier audio.

### Module 2: `test_vibration_and_hybrid.py`
- `test_vibration_pipeline_acceptable`: Verifies gravity detrending, sampling rate ($> 50$ Hz), 12 vibration features, and FFT power spectrum.
- `test_vibration_pipeline_insufficient_samples`: Verifies that $< 30$ samples returns `INSUFFICIENT_DATA`.
- `test_vibration_pipeline_zero_motion_warning`: Asserts that stationary phone readings flag `zero_motion_detected: True`.
- `test_hybrid_sensor_fusion_dual_modality`: Verifies weighted fusion ($0.65 \times s_{\text{audio}} + 0.35 \times s_{\text{vib}}$) and `HIGH` confidence.
- `test_hybrid_sensor_fusion_audio_only_fallback`: Verifies graceful fallback to `AUDIO_ONLY` when vibration data is rejected or missing.

### Module 3: `test_priority_and_api.py`
- `test_priority_engine_high_vs_low`: Verifies that high anomaly + 400 households + 0h buffer produces `HIGH PRIORITY` ($\ge 65$), while low anomaly + 40 households + 18h buffer produces `LOW PRIORITY` ($< 40$).
- `test_priority_engine_insufficient_evidence`: Verifies that missing anomaly scores safely output `INSUFFICIENT EVIDENCE`.

---

## 2. Frontend Unit Test Modules (`apps/web/__tests__/`)

### Module 1: `StatusBadge.test.tsx` (React Testing Library + Vitest)
- Renders `StatusBadge` across states (`NORMAL`, `SIGNIFICANT_DEVIATION`, `UNKNOWN` fallback).
- Renders `DemoBadge` with `SIMULATED DEMO` tooltip.

### Module 2: `vibration.test.ts` (Vitest)
- Verifies gravity detrending arithmetic ($x_i - \bar{x}$).
- Verifies sensor fusion weighting logic.
- Asserts priority formula weights sum precisely to $1.00$.
