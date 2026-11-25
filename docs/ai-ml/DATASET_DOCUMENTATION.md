# Dataset Documentation & Synthetic Signal Generation — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `scripts/seed_demo_data.py`  

---

## 1. Ground Truth & Demonstration Data Disclosure

> [!NOTE]
> **Ethical & Scientific Transparency:**  
> In compliance with strict academic and competition ethics, SVARAFLOW explicitly distinguishes between **field operational recordings** and **synthetic demonstration test benches**.
> All 23 recordings packaged in the demonstration database are **mathematically synthesized signals** generated via `scripts/seed_demo_data.py`. They are processed through the identical, real Librosa STFT and SciPy FFT pipelines used for field recordings.

---

## 2. Seeded Asset Demonstration Profiles

The seed script creates 3 illustrative demonstration pump assets with diverse mechanical profiles:

### Pump 1: `P-014` — North Hamlet Borewell Booster
- **Location:** Ward 2 — North Hamlet
- **Technical Specs:** Submersible Centrifugal 5 HP, single-stage impeller.
- **Social Context:** Serves 380 households, **0.0 hours** backup storage buffer (High vulnerability).
- **Acoustic Profile:** Fundamental baseline frequency: $110.0 \text{ Hz}$.
- **Simulated Condition:** Progressing bearing raceway pitting and suction cavitation.
  - Baseline recordings (5 samples): $110.0 \text{ Hz} \pm 0.8 \text{ Hz}$, harmonic amp $0.06$.
  - Recent monitoring observations: Harmonics spike to $138.0 \text{ Hz}$ ($+25.4\%$ shift), harmonic amplitude increases from $0.08$ to $0.36$.
  - Vibration amplitude increases from $0.18 \text{ m/s}^2$ to $1.21 \text{ m/s}^2$.
  - Result: Anomaly score $= 0.839$ (`SIGNIFICANT_DEVIATION`), Priority score $= 88.5$ (`HIGH PRIORITY`).

### Pump 2: `P-022` — East Reservoir Transfer Pump
- **Location:** Sector 5 — East Overhead Tank
- **Technical Specs:** Horizontal Centrifugal 7.5 HP.
- **Social Context:** Serves 160 households, **8.0 hours** overhead storage buffer.
- **Acoustic Profile:** Fundamental baseline frequency: $95.0 \text{ Hz}$.
- **Simulated Condition:** Mild flow turbulence and impeller wear.
  - Recent observations: Minor frequency shift from $95.0 \text{ Hz}$ to $98.0 \text{ Hz}$.
  - Result: Anomaly score $= 0.442$ (`MILD_DEVIATION`), Priority score $= 46.2$ (`MEDIUM PRIORITY`).

### Pump 3: `P-031` — School Road Community Pump
- **Location:** Ward 7 — School Road
- **Technical Specs:** Vertical Turbine 3 HP.
- **Social Context:** Serves 95 households, **12.0 hours** storage buffer.
- **Acoustic Profile:** Fundamental baseline frequency: $120.0 \text{ Hz}$.
- **Simulated Condition:** Stable healthy running.
  - Recent observations: Frequencies stable at $120.0 \text{ Hz}$ and $120.5 \text{ Hz}$.
  - Result: Anomaly score $= 0.165$ (`NORMAL`), Priority score $= 22.8$ (`LOW PRIORITY`).

---

## 3. Mathematical Synthesis Algorithms

### 3.1 Synthetic Acoustic WAV Generation (`generate_synthetic_pump_wav`)
```python
def generate_synthetic_pump_wav(base_freq: float, harmonic_amp: float, noise_amp: float, duration_sec=6.0, sr=22050):
    t = np.linspace(0, duration_sec, int(sr * duration_sec), endpoint=False)
    rng = np.random.default_rng(int(base_freq * 100 + harmonic_amp * 1000))
    signal = (
        0.35 * np.sin(2 * np.pi * base_freq * t)                       # Fundamental motor hum
        + harmonic_amp * np.sin(2 * np.pi * (base_freq * 2.5) * t)      # 2.5X shaft harmonic
        + (harmonic_amp * 0.6) * np.sin(2 * np.pi * (base_freq * 4.2) * t) # 4.2X blade pass frequency
        + noise_amp * rng.normal(0, 1, size=len(t))                    # Broadband hydraulic noise
    ).astype(np.float32)
```

### 3.2 Synthetic Casing Vibration Generation (`generate_synthetic_vibration_samples`)
```python
def generate_synthetic_vibration_samples(dominant_freq: float, vibration_amplitude: float, duration_sec=6.0, fs=60.0):
    n_samples = int(duration_sec * fs)
    t_sec = np.linspace(0, duration_sec, n_samples, endpoint=False)
    # Static gravity vector (~9.81 m/s^2 on Z-axis with mounting tilt)
    gravity_x, gravity_y, gravity_z = 0.42, 0.28, 9.78
    # Dynamic mechanical casing vibrations
    vib_x = vibration_amplitude * 0.7 * np.sin(2 * np.pi * dominant_freq * t_sec)
    vib_y = vibration_amplitude * 0.5 * np.cos(2 * np.pi * dominant_freq * t_sec)
    vib_z = vibration_amplitude * 1.0 * np.sin(2 * np.pi * (dominant_freq * 1.5) * t_sec)
```
