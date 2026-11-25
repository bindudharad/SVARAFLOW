from dataclasses import dataclass
from typing import Any, List, Optional
import numpy as np


@dataclass
class HybridAnomalyResult:
    status: str  # NORMAL, SUSPICIOUS, HIGH_RISK_ANOMALY, INSUFFICIENT_BASELINE, QUALITY_REJECTED
    combined_score: Optional[float]
    audio_score: Optional[float]
    vibration_score: Optional[float]
    confidence_level: str  # HIGH, MODERATE, LOW, NONE
    modality_status: str  # DUAL_MODALITY, AUDIO_ONLY, VIBRATION_ONLY, INSUFFICIENT
    primary_contributors: list[dict[str, Any]]
    screening_notes: list[str]
    disclaimer: str


SCREENING_DISCLAIMER = (
    "SVARAFLOW is an anomaly screening and maintenance prioritization tool. "
    "Acoustic and vibration screening results indicate behavioral deviations against the pump's approved baseline "
    "and do NOT constitute an automated mechanical diagnosis. Physical inspection by a certified technician is required."
)


def evaluate_hybrid_anomaly(
    audio_quality: str,
    vibration_quality: str,
    audio_features: Optional[list[float]],
    vibration_features: Optional[list[float]],
    audio_feature_names: Optional[list[str]],
    vibration_feature_names: Optional[list[str]],
    baseline_audio_mean: Optional[list[float]],
    baseline_audio_std: Optional[list[float]],
    baseline_vibration_mean: Optional[list[float]],
    baseline_vibration_std: Optional[list[float]],
    is_baseline_ready: bool,
    approved_sample_count: int,
    min_samples_required: int = 5,
) -> HybridAnomalyResult:
    """
    Evaluates audio and vibration feature vectors against asset baselines using hybrid sensor fusion.
    """
    notes: list[str] = []
    contributors: list[dict[str, Any]] = []

    # 1. Check baseline readiness
    if not is_baseline_ready or approved_sample_count < min_samples_required:
        return HybridAnomalyResult(
            status="INSUFFICIENT_BASELINE",
            combined_score=None,
            audio_score=None,
            vibration_score=None,
            confidence_level="NONE",
            modality_status="INSUFFICIENT",
            primary_contributors=[],
            screening_notes=[
                f"Pump has {approved_sample_count}/{min_samples_required} approved baseline recordings. "
                "Baseline model is still calibrating."
            ],
            disclaimer=SCREENING_DISCLAIMER,
        )

    # 2. Check audio quality rejection
    if audio_quality == "REJECTED":
        return HybridAnomalyResult(
            status="QUALITY_REJECTED",
            combined_score=None,
            audio_score=None,
            vibration_score=None,
            confidence_level="NONE",
            modality_status="INSUFFICIENT",
            primary_contributors=[],
            screening_notes=["Audio recording quality was REJECTED (severe clipping, noise, or silence). Re-recording required."],
            disclaimer=SCREENING_DISCLAIMER,
        )

    # 3. Audio Anomaly Score (Z-Score Mahalanobis approximation on features)
    audio_score: Optional[float] = None
    if audio_features and baseline_audio_mean and baseline_audio_std:
        a_feat = np.array(audio_features, dtype=np.float64)
        a_mean = np.array(baseline_audio_mean, dtype=np.float64)
        a_std = np.array(baseline_audio_std, dtype=np.float64) + 1e-4

        z_audio = np.abs((a_feat - a_mean) / a_std)
        # Average top 25% deviations
        top_k = max(1, len(z_audio) // 4)
        top_audio_z = np.sort(z_audio)[-top_k:]
        mean_top_z = float(np.mean(top_audio_z))

        # Sigmoid scaling from z-score to [0.0, 1.0] score
        audio_score = float(1.0 / (1.0 + np.exp(-1.2 * (mean_top_z - 2.0))))
        audio_score = min(0.99, max(0.01, audio_score))

        # Identify top audio contributors
        if audio_feature_names:
            sorted_indices = np.argsort(z_audio)[::-1]
            for idx in sorted_indices[:3]:
                feat_name = audio_feature_names[idx] if idx < len(audio_feature_names) else f"Audio Feature {idx}"
                contributors.append({
                    "modality": "audio",
                    "feature": feat_name,
                    "z_score": round(float(z_audio[idx]), 2),
                    "deviation_pct": round(float(((a_feat[idx] - a_mean[idx]) / (abs(a_mean[idx]) + 1e-5)) * 100), 1),
                })

    # 4. Vibration Anomaly Score
    vibration_score: Optional[float] = None
    vibration_available = False
    
    if vibration_quality in ["ACCEPTABLE", "WARNING"] and vibration_features:
        if baseline_vibration_mean and baseline_vibration_std:
            v_feat = np.array(vibration_features, dtype=np.float64)
            v_mean = np.array(baseline_vibration_mean, dtype=np.float64)
            v_std = np.array(baseline_vibration_std, dtype=np.float64) + 1e-4

            z_vib = np.abs((v_feat - v_mean) / v_std)
            mean_vib_z = float(np.mean(np.sort(z_vib)[-3:]))
            vibration_score = float(1.0 / (1.0 + np.exp(-1.2 * (mean_vib_z - 2.0))))
            vibration_score = min(0.99, max(0.01, vibration_score))

            if vibration_feature_names:
                v_sorted_indices = np.argsort(z_vib)[::-1]
                for idx in v_sorted_indices[:2]:
                    v_name = vibration_feature_names[idx] if idx < len(vibration_feature_names) else f"Vibration Feature {idx}"
                    contributors.append({
                        "modality": "vibration",
                        "feature": v_name,
                        "z_score": round(float(z_vib[idx]), 2),
                        "deviation_pct": round(float(((v_feat[idx] - v_mean[idx]) / (abs(v_mean[idx]) + 1e-5)) * 100), 1),
                    })
            vibration_available = True
        else:
            # Calibrating vibration baseline
            notes.append("Vibration baseline is undergoing initial calibration.")
    else:
        notes.append(f"Vibration sensing unavailable or insufficient ({vibration_quality}); falling back to acoustic screening.")

    # 5. Hybrid Sensor Fusion
    if audio_score is not None and vibration_score is not None and vibration_available:
        # Dual modality fusion
        w_audio = 0.65
        w_vib = 0.35
        combined_score = (w_audio * audio_score) + (w_vib * vibration_score)
        modality_status = "DUAL_MODALITY"
        confidence_level = "HIGH" if audio_quality == "ACCEPTABLE" and vibration_quality == "ACCEPTABLE" else "MODERATE"
    elif audio_score is not None:
        combined_score = audio_score
        modality_status = "AUDIO_ONLY"
        confidence_level = "MODERATE" if audio_quality == "ACCEPTABLE" else "LOW"
    elif vibration_score is not None:
        combined_score = vibration_score
        modality_status = "VIBRATION_ONLY"
        confidence_level = "LOW"
    else:
        return HybridAnomalyResult(
            status="QUALITY_REJECTED",
            combined_score=None,
            audio_score=None,
            vibration_score=None,
            confidence_level="NONE",
            modality_status="INSUFFICIENT",
            primary_contributors=[],
            screening_notes=["Insufficient valid acoustic and vibration data to compute anomaly score."],
            disclaimer=SCREENING_DISCLAIMER,
        )

    # 6. Status Determination
    if combined_score >= 0.70:
        status = "HIGH_RISK_ANOMALY"
        notes.append("High acoustic/vibration anomaly detected relative to baseline. Priority maintenance inspection recommended.")
    elif combined_score >= 0.40:
        status = "SUSPICIOUS"
        notes.append("Moderate acoustic/vibration deviation detected. Monitor trend across subsequent inspections.")
    else:
        status = "NORMAL"
        notes.append("Acoustic and vibration signatures are consistent with approved operational baseline.")

    return HybridAnomalyResult(
        status=status,
        combined_score=round(combined_score, 3),
        audio_score=round(audio_score, 3) if audio_score is not None else None,
        vibration_score=round(vibration_score, 3) if vibration_score is not None else None,
        confidence_level=confidence_level,
        modality_status=modality_status,
        primary_contributors=contributors,
        screening_notes=notes,
        disclaimer=SCREENING_DISCLAIMER,
    )
