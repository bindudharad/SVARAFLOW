# Data Flow & Pipelines — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `app/audio/pipeline.py`, `app/vibration/pipeline.py`, `app/api/routes/inspections.py`  

---

## 1. Dual-Sensor Inspection Ingestion Pipeline

The diagram below details the exact processing pipeline executed when an operator uploads a 10-second inspection via `POST /api/audio/upload`:

```mermaid
flowchart TD
    Upload[Multipart Form Upload] --> AudioBytes[Read Audio Binary] & VibJSON[Parse Vibration JSON]
    
    subgraph AudioProcessing [Audio Pipeline - app/audio/pipeline.py]
        AudioBytes --> Resample[Resample to 22,050 Hz Mono PCM]
        Resample --> AudioQual{Signal Quality Gate}
        AudioQual -->|Fails duration/silence/clipping| RejectAudio[Classification: REJECTED]
        AudioQual -->|Passes| AudioFeat[Extract 38 Librosa Features]
        AudioFeat --> Spectrogram[Generate 48x64 Log-Mel Matrix]
        AudioFeat --> WaveDown[Generate 360-pt Downsampled Waveform]
    end

    subgraph VibrationProcessing [Vibration Pipeline - app/vibration/pipeline.py]
        VibJSON --> MonotonicCheck[Monotonicity & Jitter Calculation]
        MonotonicCheck --> VibQual{Vibration Quality Gate}
        VibQual -->|Samples < 30| RejectVib[Classification: INSUFFICIENT_DATA]
        VibQual -->|Passes| Detrend[DC Gravity Vector Detrending]
        Detrend --> VibStats[Compute RMS, Peak, Crest Factor, Kurtosis]
        VibStats --> FFT[FFT Spectrum Analysis up to 100 Hz]
    end

    subgraph HybridDecision [Decision & Priority - app/ml/hybrid.py]
        AudioFeat & VibStats --> ActiveBase{Is Baseline ACTIVE?}
        ActiveBase -->|Yes| ScoreAudio[Isolation Forest Acoustic Score]
        ActiveBase -->|Yes| ScoreVib[Vibration Mahalanobis Z-Score]
        ActiveBase -->|No| InsuffBase[Status: INSUFFICIENT_BASELINE]
        ScoreAudio & ScoreVib --> SensorFusion[Weighted Sensor Fusion 65/35]
        SensorFusion --> StatusSelect[Status: NORMAL / MILD / SIGNIFICANT]
        StatusSelect --> PriorityEngine[5-Factor Community Priority Engine]
    end

    PriorityEngine --> DBCommit[Atomic DB Commit: 5 Interlinked Entities]
    DBCommit --> ReturnJSON[Return InspectionOut JSON to Client]
```

---

## 2. Signal Transformations & Formats

### 2.1 Audio Resampling & Standardization
1. **Input:** Arbitrary formats (`.webm`, `.mp3`, `.m4a`, `.wav`).
2. **Decoding:** `soundfile.read` or `scipy.io.wavfile.read` into 32-bit floating point array normalized to $[-1.0, 1.0]$.
3. **Resampling:** `librosa.resample` to a standardized target sample rate:
   $$f_s = 22,050 \text{ Hz}$$
4. **Channel Reduction:** Stereo to Mono conversion:
   $$y_{\text{mono}}(t) = \frac{1}{C} \sum_{c=1}^{C} y_c(t)$$
5. **Output Artifact:** Processed WAV stored via `StorageProvider` for client streaming.

### 2.2 Accelerometer DC Detrending
Smartphone accelerometers capture constant gravitational acceleration ($g \approx 9.81 \text{ m/s}^2$ on the earth-facing axis). Static gravity must be subtracted to isolate dynamic casing vibration:
$$\tilde{x}_i(t) = x_i(t) - \bar{x}_i \quad \text{for } i \in \{x, y, z\}$$
$$\text{Dynamic Resultant Magnitude: } M(t) = \sqrt{\tilde{x}^2(t) + \tilde{y}^2(t) + \tilde{z}^2(t)}$$

### 2.3 Vibration Fast Fourier Transform (FFT)
To analyze mechanical rumble, bearing impacts, and rotational harmonics:
$$X[k] = \sum_{n=0}^{N-1} M[n] \cdot e^{-j 2\pi k n / N}$$
Frequencies evaluated:
$$f_k = \frac{k \cdot f_{\text{effective}}}{N} \quad \text{for } k = 1, \dots, \frac{N}{2}$$
The dominant peak frequency $f_{\text{dominant}} = \arg\max_{f_k > 1 \text{ Hz}} |X[k]|$ is extracted along with three sub-band energy integrals (1–10 Hz, 10–25 Hz, > 25 Hz).
