# Audio Processing Pipeline Specification — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/audio/pipeline.py`  

---

## 1. Audio Ingestion & Standardization

Field recordings are uploaded in varying browser formats (`.webm`, `.mp3`, `.m4a`, `.wav`). The audio pipeline (`process_audio_file`) executes the following operations:

```mermaid
flowchart LR
    A[Raw Audio Upload] --> B[SoundFile Decode to Float32]
    B --> C[Resample to 22,050 Hz Mono PCM]
    C --> D[Quality Gate Validation]
    D --> E[Librosa 38 Feature Extraction]
    E --> F[Generate 360-pt Downsampled Waveform]
    E --> G[Generate 48x64 Log-Mel Spectrogram Matrix]
```

### 1.1 Mathematical Normalization
1. **Float32 Normalization:** Audio samples $y[n]$ are normalized to the standard $[-1.0, 1.0]$ amplitude range.
2. **Channel Downmixing:** Multi-channel stereo recordings are averaged to mono:
   $$y_{\text{mono}}[n] = \frac{1}{C} \sum_{c=1}^{C} y_c[n]$$
3. **Resampling:** Target sampling rate is fixed at:
   $$f_s = 22,050 \text{ Hz}$$
   This satisfies the Nyquist criterion for frequencies up to $11,025 \text{ Hz}$, covering acoustic cavitation noise, bearing race harmonics, and motor hum.

---

## 2. Audio Quality Gate Algorithm (`_assess_quality`)

Before executing feature extraction or ML inference, the recording is evaluated against deterministic quality thresholds:

```python
# Extracted from apps/api/app/audio/pipeline.py
rms_energy = float(np.sqrt(np.mean(np.square(y_orig))))
peak_amplitude = float(np.max(np.abs(y_orig)))
clipping_ratio = float(np.mean(np.abs(y_orig) >= 0.985))

frame_length = max(int(0.05 * sr), 256)
hop_length = max(frame_length // 2, 128)
frame_rms = librosa.feature.rms(y=y_orig, frame_length=frame_length, hop_length=hop_length)[0]
silence_ratio = float(np.mean(frame_rms < 0.004))
```

### Quality Decision Rules
1. **Duration Rejection:**
   - If $\text{duration} < 3.0 \text{ s} \implies \text{Classification: } \mathbf{REJECTED}$
   - If $3.0 \text{ s} \le \text{duration} < 6.0 \text{ s} \implies \text{Classification: } \mathbf{WARNING}$ ("Shorter than recommended 10s protocol")
2. **Silence / Low Signal Rejection:**
   - If $\text{RMS} < 0.002$ or $\text{silence\_ratio} > 0.85 \implies \text{Classification: } \mathbf{REJECTED}$ ("Audio is silent or microphone level too low")
3. **Saturation / Clipping Rejection:**
   - If $\text{clipping\_ratio} > 0.05 \implies \text{Classification: } \mathbf{REJECTED}$ ("Audio is heavily clipped; >5% saturated samples")
   - If $0.01 < \text{clipping\_ratio} \le 0.05 \implies \text{Classification: } \mathbf{WARNING}$ ("Minor clipping detected")
4. **Estimated SNR Calculation:**
   For continuous steady-state machinery, if energy is strong across all frames ($\text{RMS} \ge 0.02$ and $\text{silence\_ratio} < 0.2$), SNR is measured relative to background ambient threshold ($0.002$):
   $$\text{SNR}_{\text{dB}} = 20 \cdot \log_{10}\left(\frac{\max(\text{signal\_rms}, 0.002)}{0.002}\right)$$
   Otherwise, calculated against the 10th percentile noise floor:
   $$\text{SNR}_{\text{dB}} = 20 \cdot \log_{10}\left(\frac{\max(\text{signal\_rms}, 10^{-7})}{\text{noise\_floor\_rms}}\right)$$

---

## 3. Spectrogram & Waveform Generation for UI

To prevent transmitting multi-megabyte raw arrays to mobile browsers, the backend pre-computes compressed visual matrices:

1. **Downsampled Waveform (`_downsample_waveform`):** Decimates the $220,500$-sample array ($10\text{s} \times 22,050\text{Hz}$) down to $360$ evenly spaced points, rounded to 5 decimal places ($\approx 2.5 \text{ KB}$).
2. **Log-Mel Spectrogram Matrix (`_compute_spectrogram_summary`):**
   - Fast Fourier Transform window: $N_{\text{FFT}} = 1,024$, $\text{hop\_length} = 512$.
   - Mel Filterbank: $n_{\text{mels}} = 48$ logarithmic frequency bands between $20 \text{ Hz}$ and $11,000 \text{ Hz}$.
   - Time Frames: Resampled to $64$ temporal slices.
   - Values: Decibel-scaled power spectrogram normalized between $0.0$ and $1.0$ for direct WebGL/Canvas rendering.
