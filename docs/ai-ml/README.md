# AI/ML & Signal Processing Documentation Index — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  

---

## AI/ML & Signal Intelligence Subsystem Documentation

This series provides complete mathematical, algorithmic, and engineering documentation of SVARAFLOW's dual-modality signal processing, baseline calibration, and hybrid machine learning screening engine.

| Document | Focus Area | Key Contents |
|---|---|---|
| [AI_ML_OVERVIEW.md](AI_ML_OVERVIEW.md) | High-Level AI/ML Philosophy | Unsupervised anomaly screening vs. supervised classification, scientific boundary definitions. |
| [AUDIO_PROCESSING.md](AUDIO_PROCESSING.md) | Librosa Audio Pipeline | Audio normalization, bandpass filtering, 22.05 kHz resampling, clipping & silence detection. |
| [VIBRATION_PROCESSING.md](VIBRATION_PROCESSING.md) | Accelerometer Vibration Pipeline | Gravity detrending, sampling jitter assessment, time-domain stats, FFT power spectral density. |
| [FEATURE_EXTRACTION.md](FEATURE_EXTRACTION.md) | 38 Audio + 12 Vibration Features | Mathematical formulas and engineering justification for all 50 extracted feature variables. |
| [BASELINE_MANAGEMENT.md](BASELINE_MANAGEMENT.md) | Asset & Device Baselines | 5-sample calibration protocol, mean/std vectors, phone hardware offsets, recalibration rules. |
| [ANOMALY_DETECTION.md](ANOMALY_DETECTION.md) | Isolation Forest Engine | Model training, tree ensemble isolation logic, continuous score mapping ($0.00$ to $1.00$). |
| [HYBRID_SENSOR_FUSION.md](HYBRID_SENSOR_FUSION.md) | Multi-Modal Decision Fusion | Weighted fusion math (65% Audio / 35% Vibration), modality agreement, graceful off-casing fallback. |
| [MODEL_EVALUATION.md](MODEL_EVALUATION.md) | Benchmark Tests & Verification | Synthetic frequency shifting tests, sensitivity validation, confusion matrix against simulated baselines. |
| [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md) | Datasets & Synthetic Generation | 23 seeded demonstration recordings, synthesis equations, harmonic noise parameters. |
| [ML_LIMITATIONS.md](ML_LIMITATIONS.md) | Engineering Boundaries & Limitations | Domain shift, background noise thresholds, sensor frequency limits, and non-diagnostic disclaimers. |
