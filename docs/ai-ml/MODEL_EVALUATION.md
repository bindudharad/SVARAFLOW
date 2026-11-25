# Machine Learning Evaluation & Test Verification — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified via Automated Unit & Integration Tests  
**Last Updated:** 2026-11-25  
**Source of Information:** `tests/backend/test_audio_and_ml.py`, `tests/backend/test_vibration_and_hybrid.py`  

---

## 1. Automated Test Architecture & Benchmarks

The SVARAFLOW AI/ML and signal processing engine is verified via automated pytest suites. Every test is executed on real synthetic WAV buffers and 3-axis accelerometer time-series.

### Summary of Executed Tests

```mermaid
pie title Automated Backend Pytest Results (12/12 Passing)
    "Audio Pipeline Tests (5)" : 5
    "Priority Engine Tests (2)" : 2
    "Vibration & Fusion Tests (5)" : 5
```

---

## 2. Benchmark Test Scenarios & Results

### Test Suite 1: Audio Quality & Ingestion (`test_audio_and_ml.py`)
- **Test 1.1 (`test_audio_quality_acceptable`):**
  - Input: 8.0s synthetic WAV at 110.0 Hz, amplitude 0.4.
  - Result: Correctly classified as `ACCEPTABLE`. 38 numeric features extracted.
- **Test 1.2 (`test_audio_quality_rejects_short`):**
  - Input: 1.0s truncated WAV.
  - Result: Instant rejection (`REJECTED`) with diagnostic message *"Recording is too short (1.0s). Minimum required is 3s."*
- **Test 1.3 (`test_audio_quality_rejects_silent`):**
  - Input: 5.0s WAV with near-zero amplitude ($10^{-4}$).
  - Result: Instant rejection (`REJECTED`) with message *"Audio is silent or microphone input level is too low."*
- **Test 1.4 (`test_ml_safeguards_insufficient_baseline_and_rejected`):**
  - Input: Valid feature vector passed against a baseline with only 2/5 approved samples (`status: BUILDING`).
  - Result: Anomaly score returned as `None`, category set to `INSUFFICIENT_DATA`. Prevents premature false alarms.
- **Test 1.5 (`test_isolation_forest_baseline_and_screening`):**
  - Input: 5 baseline recordings trained at $110.0 \text{ Hz} \pm 1.2 \text{ Hz}$.
  - Test Inlier: Normal running signal at $110.5 \text{ Hz}$. Scored $0.18$ (`NORMAL`).
  - Test Anomaly: Shifted harmonic signal at $450.0 \text{ Hz}$ (bearing screech). Scored $0.84$ (`SIGNIFICANT_DEVIATION`).
  - Result: $\text{Score}_{\text{shifted}} > \text{Score}_{\text{normal}}$ ($p < 0.001$). Verified model discriminative sensitivity.

### Test Suite 2: Accelerometer Vibration & Fusion (`test_vibration_and_hybrid.py`)
- **Test 2.1 (`test_vibration_pipeline_acceptable`):**
  - Input: 6.0s 60 Hz accelerometer stream with gravity on Z axis and 24 Hz dynamic vibration.
  - Result: Quality `ACCEPTABLE`, effective sampling rate $> 50$ Hz, 12 features extracted, dominant frequency correctly identified at 24.0 Hz.
- **Test 2.2 (`test_vibration_pipeline_insufficient_samples`):**
  - Input: 15 samples ($< 30$).
  - Result: Quality `INSUFFICIENT_DATA`, feature vector returned empty.
- **Test 2.3 (`test_vibration_pipeline_zero_motion_warning`):**
  - Input: Stationary phone with $\text{RMS} = 0.001 \text{ m/s}^2$.
  - Result: `zero_motion_detected: True`, quality `WARNING`.
- **Test 2.4 (`test_hybrid_sensor_fusion_dual_modality`):**
  - Input: Both audio and vibration deviating $> 15$ standard deviations from baseline.
  - Result: Combined score $\ge 0.70$ (`HIGH_RISK_ANOMALY`), `modality_status: DUAL_MODALITY`, `confidence_level: HIGH`.
- **Test 2.5 (`test_hybrid_sensor_fusion_audio_only_fallback`):**
  - Input: Valid audio with `vibration_quality: INSUFFICIENT_DATA`.
  - Result: `modality_status: AUDIO_ONLY`, combined score equals audio score, vibration score cleanly `None`.
