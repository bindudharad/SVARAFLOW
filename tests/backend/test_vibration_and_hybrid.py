from pathlib import Path
import sys
import numpy as np

API_DIR = Path(__file__).resolve().parents[2] / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from app.vibration.pipeline import process_vibration_samples
from app.ml.hybrid import evaluate_hybrid_anomaly


def _make_samples(fs=60.0, duration=6.0, freq=25.0, amp=0.2, gravity_z=9.81, noise=0.02):
    n = int(fs * duration)
    t_sec = np.linspace(0, duration, n, endpoint=False)
    rng = np.random.default_rng(42)
    samples = []
    for i in range(n):
        samples.append({
            "t": 1000.0 + t_sec[i] * 1000.0,
            "x": round(float(amp * np.sin(2 * np.pi * freq * t_sec[i]) + noise * rng.normal(0, 1)), 4),
            "y": round(float(amp * 0.6 * np.cos(2 * np.pi * freq * t_sec[i]) + noise * rng.normal(0, 1)), 4),
            "z": round(float(gravity_z + amp * np.sin(2 * np.pi * freq * 1.5 * t_sec[i]) + noise * rng.normal(0, 1)), 4),
        })
    return samples


def test_vibration_pipeline_acceptable():
    samples = _make_samples(duration=6.0, freq=24.0, amp=0.25)
    res = process_vibration_samples(samples, device_model="Pixel 8 Pro")
    assert res.quality.classification == "ACCEPTABLE"
    assert res.sample_count == len(samples)
    assert res.effective_sample_rate_hz > 50.0
    assert len(res.feature_vector) == 12
    assert "vibration_rms_magnitude" in res.feature_names
    assert res.summary_stats["dominant_frequency_hz"] > 10.0
    assert len(res.raw_data_summary["timestamps"]) > 0
    assert len(res.fft_spectrum_summary["frequencies"]) > 0


def test_vibration_pipeline_insufficient_samples():
    few_samples = _make_samples(duration=0.3, freq=24.0)[:15]
    res = process_vibration_samples(few_samples)
    assert res.quality.classification == "INSUFFICIENT_DATA"
    assert res.sample_count == 15
    assert len(res.feature_vector) == 0


def test_vibration_pipeline_zero_motion_warning():
    # Phone left on flat non-vibrating surface
    samples = _make_samples(duration=6.0, freq=24.0, amp=0.001, noise=0.0001)
    res = process_vibration_samples(samples)
    assert res.quality.zero_motion_detected is True
    assert res.quality.classification == "WARNING"


def test_hybrid_sensor_fusion_dual_modality():
    # Baseline vectors (12 vibration features, 38 audio features)
    a_mean = [0.1] * 38
    a_std = [0.02] * 38
    v_mean = [0.2] * 12
    v_std = [0.03] * 12

    # Test 1: Both normal
    normal_res = evaluate_hybrid_anomaly(
        audio_quality="ACCEPTABLE",
        vibration_quality="ACCEPTABLE",
        audio_features=[0.105] * 38,
        vibration_features=[0.205] * 12,
        audio_feature_names=[f"a_{i}" for i in range(38)],
        vibration_feature_names=[f"v_{i}" for i in range(12)],
        baseline_audio_mean=a_mean,
        baseline_audio_std=a_std,
        baseline_vibration_mean=v_mean,
        baseline_vibration_std=v_std,
        is_baseline_ready=True,
        approved_sample_count=5,
    )
    assert normal_res.status == "NORMAL"
    assert normal_res.modality_status == "DUAL_MODALITY"
    assert normal_res.combined_score < 0.40

    # Test 2: Both exhibiting anomaly
    anomaly_res = evaluate_hybrid_anomaly(
        audio_quality="ACCEPTABLE",
        vibration_quality="ACCEPTABLE",
        audio_features=[0.45] * 38,  # > 15 standard deviations
        vibration_features=[0.95] * 12,  # > 25 standard deviations
        audio_feature_names=[f"a_{i}" for i in range(38)],
        vibration_feature_names=[f"v_{i}" for i in range(12)],
        baseline_audio_mean=a_mean,
        baseline_audio_std=a_std,
        baseline_vibration_mean=v_mean,
        baseline_vibration_std=v_std,
        is_baseline_ready=True,
        approved_sample_count=5,
    )
    assert anomaly_res.status == "HIGH_RISK_ANOMALY"
    assert anomaly_res.confidence_level == "HIGH"
    assert anomaly_res.modality_status == "DUAL_MODALITY"
    assert anomaly_res.combined_score >= 0.70
    assert len(anomaly_res.primary_contributors) > 0


def test_hybrid_sensor_fusion_audio_only_fallback():
    a_mean = [0.1] * 38
    a_std = [0.02] * 38

    # When vibration quality is REJECTED or INSUFFICIENT
    res = evaluate_hybrid_anomaly(
        audio_quality="ACCEPTABLE",
        vibration_quality="INSUFFICIENT_DATA",
        audio_features=[0.45] * 38,
        vibration_features=None,
        audio_feature_names=[f"a_{i}" for i in range(38)],
        vibration_feature_names=None,
        baseline_audio_mean=a_mean,
        baseline_audio_std=a_std,
        baseline_vibration_mean=None,
        baseline_vibration_std=None,
        is_baseline_ready=True,
        approved_sample_count=5,
    )
    assert res.modality_status == "AUDIO_ONLY"
    assert res.combined_score == res.audio_score
    assert res.vibration_score is None
