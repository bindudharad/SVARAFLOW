from dataclasses import dataclass
from pathlib import Path
import pickle
from typing import Any, Optional

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler


MODEL_VERSION = "isolation-forest-v1"


@dataclass
class AnomalyScreeningResult:
    anomaly_score: Optional[float]  # 0.0 (normal) to 1.0 (high deviation); None when insufficient/rejected
    category: str
    reliability_indicator: str
    explanation: str
    feature_deviations: dict[str, Any]
    recommended_action: str
    is_repeated_deviation: bool


def train_pump_baseline_model(
    feature_vectors: list[list[float]],
    artifact_path: Path,
) -> tuple[list[float], list[float], str]:
    """Train a pump-specific StandardScaler + IsolationForest on technician-approved baseline recordings."""
    X = np.array(feature_vectors, dtype=np.float64)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    model = IsolationForest(
        n_estimators=100,
        contamination=0.08,
        random_state=42,
    )
    model.fit(X_scaled)

    artifact_path.parent.mkdir(parents=True, exist_ok=True)
    with open(artifact_path, "wb") as f:
        pickle.dump({"scaler": scaler, "model": model, "version": MODEL_VERSION}, f)

    feature_mean = [round(float(v), 6) for v in np.mean(X, axis=0)]
    feature_std = [round(float(max(v, 1e-5)), 6) for v in np.std(X, axis=0)]
    return feature_mean, feature_std, str(artifact_path)


def evaluate_recording_against_baseline(
    feature_vector: list[float],
    feature_names: list[str],
    quality_classification: str,
    baseline_status: str,
    baseline_sample_count: int,
    min_samples_required: int,
    feature_mean: Optional[list[float]],
    feature_std: Optional[list[float]],
    model_artifact_path: Optional[str],
    recent_anomaly_scores: list[float],
) -> AnomalyScreeningResult:
    """
    Screen a recording against its pump-specific baseline.
    Never fabricates a score if audio is rejected or baseline is insufficient.
    Never names a specific mechanical fault.
    """
    if quality_classification == "REJECTED":
        return AnomalyScreeningResult(
            anomaly_score=None,
            category="REJECTED_AUDIO",
            reliability_indicator="UNRELIABLE_AUDIO",
            explanation=(
                "Audio quality was rejected due to capture issues (e.g., clipping, silence, or excessive noise). "
                "Anomaly screening was withheld to prevent false alerts."
            ),
            feature_deviations={},
            recommended_action="RE-RECORD",
            is_repeated_deviation=False,
        )

    if baseline_status != "ACTIVE" or baseline_sample_count < min_samples_required or not feature_mean or not feature_std:
        return AnomalyScreeningResult(
            anomaly_score=None,
            category="INSUFFICIENT_DATA",
            reliability_indicator="INSUFFICIENT_BASELINE",
            explanation=(
                f"Asset baseline is currently '{baseline_status}' ({baseline_sample_count}/{min_samples_required} "
                "approved samples). Collect and approve baseline recordings before automated anomaly screening."
            ),
            feature_deviations={},
            recommended_action="BASELINE INSUFFICIENT",
            is_repeated_deviation=False,
        )

    x = np.array(feature_vector, dtype=np.float64).reshape(1, -1)
    mean_arr = np.array(feature_mean, dtype=np.float64)
    std_arr = np.array(feature_std, dtype=np.float64)

    # Compute per-feature z-scores for explainability
    z_scores = (x[0] - mean_arr) / np.maximum(std_arr, 1e-5)
    mean_abs_z = float(np.mean(np.abs(z_scores)))

    if_score_component = 0.0
    if model_artifact_path and Path(model_artifact_path).exists():
        with open(model_artifact_path, "rb") as f:
            bundle = pickle.load(f)
        scaler: StandardScaler = bundle["scaler"]
        model: IsolationForest = bundle["model"]
        x_scaled = scaler.transform(x)
        # decision_function > 0 is inlier, < 0 is outlier. Map roughly [-0.35, 0.25] -> [1.0, 0.0]
        raw_decision = float(model.decision_function(x_scaled)[0])
        if_score_component = float(np.clip(0.5 - raw_decision * 1.8, 0.0, 1.0))
    else:
        if_score_component = float(np.clip((mean_abs_z - 0.5) / 3.5, 0.0, 1.0))

    z_component = float(np.clip((mean_abs_z - 0.6) / 3.2, 0.0, 1.0))
    anomaly_score = round(float(np.clip(0.65 * if_score_component + 0.35 * z_component, 0.0, 1.0)), 4)

    # Top 4 deviating features
    top_indices = np.argsort(np.abs(z_scores))[::-1][:4]
    deviations: dict[str, Any] = {}
    top_desc: list[str] = []
    for idx in top_indices:
        fname = feature_names[idx] if idx < len(feature_names) else f"feature_{idx}"
        z_val = round(float(z_scores[idx]), 2)
        deviations[fname] = {
            "z_score": z_val,
            "observed": round(float(x[0][idx]), 4),
            "baseline_mean": round(float(mean_arr[idx]), 4),
        }
        top_desc.append(f"{fname} ({z_val:+.2f}σ)")

    # Determine category & repeated deviation
    recent_elevated = sum(1 for s in recent_anomaly_scores[-3:] if s >= 0.48)
    is_repeated = anomaly_score >= 0.48 and recent_elevated >= 1

    if anomaly_score >= 0.65:
        category = "SIGNIFICANT_DEVIATION"
        action = "INSPECT PUMP"
        explanation = (
            f"Acoustic profile shows significant deviation (score {anomaly_score:.2f}) from this pump's "
            f"v{baseline_sample_count}-sample baseline. Strongest shifts in {', '.join(top_desc[:3])}. "
            "Physical technician inspection is recommended to determine root cause."
        )
    elif anomaly_score >= 0.42:
        category = "MILD_DEVIATION"
        action = "INSPECT PUMP" if is_repeated else "CONTINUE MONITORING"
        explanation = (
            f"Moderate acoustic shift (score {anomaly_score:.2f}) observed relative to asset baseline "
            f"({', '.join(top_desc[:3])}). "
            + (
                "Repeated deviation across recent recordings warrants physical inspection."
                if is_repeated
                else "Single mild deviation; continue monitoring and re-sample to confirm trend."
            )
        )
    else:
        category = "NORMAL"
        action = "CONTINUE MONITORING"
        explanation = (
            f"Acoustic signature aligns with this pump's historical baseline (score {anomaly_score:.2f}). "
            "No unusual acoustic shift detected."
        )

    reliability = "HIGH" if quality_classification == "ACCEPTABLE" and baseline_sample_count >= 5 else "MODERATE"
    if quality_classification == "WARNING":
        reliability = "MODERATE_QUALITY_WARNING"

    return AnomalyScreeningResult(
        anomaly_score=anomaly_score,
        category=category,
        reliability_indicator=reliability,
        explanation=explanation,
        feature_deviations=deviations,
        recommended_action=action,
        is_repeated_deviation=is_repeated,
    )
