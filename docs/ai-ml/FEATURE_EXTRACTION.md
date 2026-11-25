# Feature Extraction Specifications (38 Audio + 12 Vibration) — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/audio/pipeline.py`, `apps/api/app/vibration/pipeline.py`  

---

## 1. Overview: The 50-Dimensional Dual Feature Vector

SVARAFLOW extracts a deterministic 50-dimensional feature vector across two physical sensing channels:
- **38 Acoustic Features:** Extracted via Librosa over 1.0-second sliding segments (50% overlap).
- **12 Accelerometer Features:** Extracted via SciPy/NumPy over the detrended 3-axis vibration time-series.

---

## 2. Audio Features (38 Features)

| Feature Index | Feature Name | Mathematical Definition | Mechanical & Diagnostic Significance |
|---|---|---|---|
| **0** | `rms_mean` | $\frac{1}{M}\sum \sqrt{\frac{1}{N}\sum x^2[n]}$ | Overall acoustic power; detects dry running or overload. |
| **1** | `rms_std` | $\text{std}(\text{RMS}_m)$ | Temporal energy pulsation; detects hydraulic surging. |
| **2** | `spectral_centroid_mean` | $\frac{\sum f \cdot S(f)}{\sum S(f)}$ | "Brightness" of sound; increases dramatically during cavitation. |
| **3** | `spectral_centroid_std` | $\text{std}(\text{Centroid}_m)$ | Frequency jitter caused by turbulent bubble collapse. |
| **4** | `spectral_bandwidth_mean` | $\sqrt{\frac{\sum (f - \bar{f})^2 S(f)}{\sum S(f)}}$ | Spectral spread; wide during broad-band cavitation noise. |
| **5** | `spectral_bandwidth_std` | $\text{std}(\text{Bandwidth}_m)$ | Bandwidth instability during intermittent suction blockage. |
| **6** | `spectral_rolloff_mean` | $f_{85\%}$ where $\sum_0^f S = 0.85 \sum_0^\infty S$ | High-frequency acoustic energy concentration. |
| **7** | `spectral_rolloff_std` | $\text{std}(\text{Rolloff}_m)$ | Stability of acoustic envelope. |
| **8** | `zero_crossing_rate_mean` | $\frac{1}{2N}\sum \|\text{sgn}(x[n]) - \text{sgn}(x[n-1])\|$ | Dominance of high-frequency white noise vs. low-frequency tone. |
| **9** | `zero_crossing_rate_std` | $\text{std}(\text{ZCR}_m)$ | Turbulence fluctuation. |
| **10** | `spectral_flatness_mean` | $\frac{\exp(\frac{1}{K}\sum \ln S_k)}{\frac{1}{K}\sum S_k}$ | Tonality vs. noise; cavitation creates high flatness (white noise). |
| **11** | `spectral_flatness_std` | $\text{std}(\text{Flatness}_m)$ | Acoustic texture variation. |
| **12–24** | `mfcc_1_mean` to `mfcc_13_mean` | Mel-frequency cepstral coefficients | Captures the psychoacoustic spectral timbre of the pump motor. |
| **25–37** | `mfcc_1_std` to `mfcc_13_std` | Standard deviation of 13 MFCCs | Dynamic spectral envelope stability. |

---

## 3. Vibration Features (12 Features)

| Feature Index | Feature Name | Mathematical Definition | Mechanical & Diagnostic Significance |
|---|---|---|---|
| **0** | `vibration_rms_x` | $\sqrt{\frac{1}{N}\sum \tilde{x}^2[n]}$ | Lateral casing shake; detects horizontal unbalance and soft foot. |
| **1** | `vibration_rms_y` | $\sqrt{\frac{1}{N}\sum \tilde{y}^2[n]}$ | Axial casing movement; detects shaft angular misalignment. |
| **2** | `vibration_rms_z` | $\sqrt{\frac{1}{N}\sum \tilde{z}^2[n]}$ | Normal casing thrust; detects bearing fatigue and foundation looseness. |
| **3** | `vibration_rms_magnitude` | $\sqrt{\frac{1}{N}\sum M^2[n]}$ | Total kinematic vibration severity (ISO 10816 criteria). |
| **4** | `vibration_peak_accel` | $\max \|M[n]\|$ | Maximum mechanical shock acceleration ($\text{m/s}^2$). |
| **5** | `vibration_crest_factor` | $\frac{\text{Peak}}{\text{RMS}}$ | Spikiness of vibration; high values (> 4.0) indicate bearing cage distress. |
| **6** | `vibration_kurtosis` | $\frac{\frac{1}{N}\sum (M - \bar{M})^4}{\sigma^4}$ | Statistical measure of transient mechanical impacts (normal Gaussian = 3.0; bearing defects > 6.0). |
| **7** | `vibration_dominant_freq_hz` | $\arg\max_{f > 1\text{Hz}} \|X(f)\|$ | Fundamental excitation frequency (identifies 1X or 2X shaft rotational speed). |
| **8** | `vibration_spectral_centroid_hz` | $\frac{\sum f \cdot \|X(f)\|}{\sum \|X(f)\|}$ | Weighted center of mechanical vibration mass. |
| **9** | `vibration_band_low_energy` | $\frac{1}{K_{\text{low}}}\sum_{1}^{10\text{Hz}} \|X(f)\|$ | Structural looseness and low-frequency resonance band. |
| **10** | `vibration_band_mid_energy` | $\frac{1}{K_{\text{mid}}}\sum_{10}^{25\text{Hz}} \|X(f)\|$ | Running speed operational band (1,450 RPM synchronous). |
| **11** | `vibration_band_high_energy` | $\frac{1}{K_{\text{high}}}\sum_{25}^{50+\text{Hz}} \|X(f)\|$ | Bearing impact bursts and 2-pole electrical slip harmonics. |
