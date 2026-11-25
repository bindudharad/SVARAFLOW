# Hybrid Sensor Fusion Decision Engine — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/ml/hybrid.py`  

---

## 1. Multi-Modal Decision Philosophy

An acoustic microphone and a casing accelerometer offer complementary perspectives on pump health:
- **Acoustic Microphone:** Exceptional sensitivity to high-frequency fluid phenomena (cavitation bubble collapse, turbulent pipe hiss, internal whistling), but vulnerable to ambient airborne background noise (passing tractors, barking dogs).
- **Casing Accelerometer:** Insensitive to airborne noise, but directly couples to low-frequency mechanical casing shake (bearing impact pulses, shaft unbalance, loose mounting bolts).

By fusing both channels, SVARAFLOW eliminates false alarms and maximizes screening reliability:

```mermaid
flowchart TD
    subgraph Inputs [Dual Sensing Inputs]
        Audio[Microphone Acoustic Capture]
        Vib[Casing Accelerometer Capture]
    end

    subgraph QualityGates [Independent Quality Gates]
        AQG{Audio Quality Gate}
        VQG{Vibration Quality Gate}
    end

    subgraph ModalityScorers [Modality Scorers]
        AScore[Acoustic Isolation Forest Score: s_audio]
        VScore[Vibration Mahalanobis Score: s_vib]
    end

    Audio --> AQG
    Vib --> VQG

    AQG -->|REJECTED| RejectAll[QUALITY_REJECTED: Prompt Re-Record]
    AQG -->|ACCEPTABLE| AScore

    VQG -->|INSUFFICIENT/OFF-CASING| FallbackAudio[Modality: AUDIO_ONLY]
    VQG -->|ACCEPTABLE| VScore

    AScore & VScore --> FusionFormula[Weighted Fusion: 0.65 * s_audio + 0.35 * s_vib]
    AScore --> FallbackAudio

    FusionFormula --> DualResult[Modality: DUAL_MODALITY<br/>Confidence: HIGH]
    FallbackAudio --> SingleResult[Modality: AUDIO_ONLY<br/>Confidence: MODERATE]
```

---

## 2. Sensor Fusion Mathematics (`apps/api/app/ml/hybrid.py`)

### 2.1 Vibration Anomaly Score ($s_{\text{vib}}$)
For an observed 12-dimensional vibration feature vector $\mathbf{v} \in \mathbb{R}^{12}$:
$$z_{\text{vib}, k} = \left| \frac{v_k - \mu_{\text{vib}, k}}{\sigma_{\text{vib}, k} + 10^{-4}} \right| \quad \text{for } k = 1, \dots, 12$$
Taking the average of the top 3 highest feature deviations:
$$\bar{z}_{\text{top3}} = \frac{1}{3} \sum \text{top\_3}(z_{\text{vib}})$$
The vibration anomaly score is mapped continuously via sigmoid:
$$s_{\text{vib}} = \frac{1}{1 + \exp\left(-1.2 \cdot (\bar{z}_{\text{top3}} - 2.0)\right)}$$

### 2.2 Dual Modality Weighted Fusion
When both audio and vibration data pass their respective quality checks:
$$s_{\text{combined}} = w_{\text{audio}} \cdot s_{\text{audio}} + w_{\text{vib}} \cdot s_{\text{vib}}$$
where default production weights are:
$$w_{\text{audio}} = 0.65, \quad w_{\text{vib}} = 0.35$$

### 2.3 Confidence & Modality Matrix

| Audio Quality | Vibration Quality | Modality Assigned | Combined Score | Confidence Level |
|---|---|---|---|---|
| `ACCEPTABLE` | `ACCEPTABLE` | `DUAL_MODALITY` | $0.65 s_{\text{audio}} + 0.35 s_{\text{vib}}$ | **HIGH** |
| `ACCEPTABLE` | `WARNING` | `DUAL_MODALITY` | $0.65 s_{\text{audio}} + 0.35 s_{\text{vib}}$ | **MODERATE** |
| `ACCEPTABLE` | `INSUFFICIENT_DATA` / `REJECTED` | `AUDIO_ONLY` | $s_{\text{audio}}$ | **MODERATE** |
| `WARNING` | `ACCEPTABLE` | `DUAL_MODALITY` | $0.65 s_{\text{audio}} + 0.35 s_{\text{vib}}$ | **MODERATE** |
| `REJECTED` | Any | `INSUFFICIENT` | `None` | **NONE** (Prompt re-record) |

---

## 3. Graceful Fallback (No Fabricated Scores)

If a field technician records an inspection with the smartphone held in the air rather than pressed firmly against the pump casing:
1. The vibration pipeline detects low acceleration magnitude ($\text{RMS} < 0.02 \text{ m/s}^2$) or zero samples.
2. The pipeline flags `zero_motion_detected: True` and sets vibration quality to `WARNING` or `INSUFFICIENT_DATA`.
3. The fusion engine **does not fabricate** a vibration score. It cleanly sets `vibration_anomaly_score: null`, transitions `modality_status` to `AUDIO_ONLY`, and outputs an explicit diagnostic note:
   > *"Vibration sensing unavailable or insufficient; falling back to acoustic screening."*
