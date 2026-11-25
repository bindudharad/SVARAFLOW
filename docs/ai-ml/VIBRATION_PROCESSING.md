# Accelerometer Vibration Processing Pipeline — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/vibration/pipeline.py`  

---

## 1. Physical Principle & Sensor Interface

During inspection capture, the field operator places the smartphone flat against the pump's outer cast-iron bearing casing. The browser's HTML5 `DeviceMotionEvent` captures linear acceleration along three orthogonal axes:
- **$X$-Axis:** Lateral casing movement (parallel to smartphone screen width).
- **$Y$-Axis:** Axial casing movement (parallel to smartphone screen height).
- **$Z$-Axis:** Normal casing thrust (perpendicular into the pump casing).

```mermaid
flowchart LR
    A[Browser DeviceMotionEvent Stream] --> B[Sample Validation Count >= 30]
    B --> C[Timestamp Monotonicity & Jitter Calculation]
    C --> D[Constant DC Gravity Detrending]
    D --> E[Time-Domain Feature Extraction RMS, Crest, Kurtosis]
    E --> F[Real FFT Power Spectral Density]
    F --> G[Downsample Traces 100 pts & FFT Spectrum 80 pts]
```

---

## 2. Ingestion & Quality Validation (`process_vibration_samples`)

### 2.1 Minimum Sample Requirement
- If sample count $N < 30 \implies \text{Classification: } \mathbf{INSUFFICIENT\_DATA}$ (feature vector is returned empty, preventing spurious inferences).

### 2.2 Effective Sampling Rate ($f_{\text{effective}}$) and Jitter
Mobile operating systems throttle background web sensor events. The pipeline calculates interval statistics:
$$\Delta t_i = t_{i} - t_{i-1}$$
$$f_{\text{effective}} = \frac{1}{\text{median}(\Delta t_i)} \quad \text{for } \Delta t_i > 1 \text{ ms}$$
$$\text{Jitter}_{\text{ms}} = \text{std}(\Delta t_i) \cdot 1,000$$

- If $f_{\text{effective}} < 25.0 \text{ Hz} \implies \text{Classification: } \mathbf{WARNING}$ ("Low accelerometer sample rate; high harmonics may be aliased").
- If $\text{Jitter}_{\text{ms}} > 20.0 \text{ ms} \implies \text{Warning: }$ ("Accelerometer sampling jitter detected").

### 2.3 Sensor Clipping & Saturation Test
Typical smartphone MEMS accelerometers have a full-scale range of $\pm 2g$ ($\approx 19.6 \text{ m/s}^2$) up to $\pm 8g$ ($\approx 78.4 \text{ m/s}^2$).
- If maximum raw acceleration exceeds $35.0 \text{ m/s}^2$ and $> 5\%$ of samples saturate:
  $$\implies \text{Classification: } \mathbf{WARNING} \text{ ('Mechanical shock clipping observed')}$$

### 2.4 Zero-Motion / Off-Casing Test
If the phone was laid on a stationary table rather than held against a running pump:
$$\text{RMS}_{\text{magnitude}} = \sqrt{\frac{1}{N} \sum_{n=1}^{N} M_{\text{detrended}}^2[n]} < 0.02 \text{ m/s}^2$$
$$\implies \mathbf{WARNING} \text{ ('Extremely low vibration. Confirm phone is held firmly against pump casing')}$$

---

## 3. Fast Fourier Transform & Spectral Analysis

To identify mechanical shaft unbalance, motor pole pass frequencies, and vane pass frequencies:
1. **Real FFT Execution:**
   $$\mathbf{X} = \text{rfft}(M_{\text{detrended}})$$
   $$\mathbf{F} = \text{rfftfreq}(N, d=1/f_{\text{effective}})$$
2. **Dominant Peak Frequency:**
   $$f_{\text{dominant}} = \mathbf{F}\left[1 + \arg\max_{k \ge 1} |\mathbf{X}[k]|\right]$$
3. **Spectral Centroid:**
   $$\text{Centroid} = \frac{\sum_{k} \mathbf{F}[k] \cdot |\mathbf{X}[k]|}{\sum_{k} |\mathbf{X}[k]| + 10^{-6}}$$
4. **Three Sub-Band Energies:**
   - **Low Band ($1.0–10.0 \text{ Hz}$):** Structural resonance, soft foot, loose mounting bolts.
   - **Mid Band ($10.0–25.0 \text{ Hz}$):** Rotational speed harmonics (1,450 RPM = $24.1 \text{ Hz}$).
   - **High Band ($> 25.0 \text{ Hz}$):** Motor 2-pole synchronous harmonics (2,900 RPM = $48.3 \text{ Hz}$) and bearing defect impact bursts.
