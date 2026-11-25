import io
from pathlib import Path
import sys

import numpy as np
import soundfile as sf

API_DIR = Path(__file__).resolve().parents[2] / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from app.audio.pipeline import process_audio_file
from app.ml.anomaly import evaluate_recording_against_baseline, train_pump_baseline_model


def _make_wav(freq=110.0, amp=0.4, duration=5.0, sr=22050) -> bytes:
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    sig = (amp * np.sin(2 * np.pi * freq * t)).astype(np.float32)
    buf = io.BytesIO()
    sf.write(buf, sig, sr, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def test_audio_quality_acceptable():
    wav = _make_wav(freq=110.0, amp=0.4, duration=8.0)
    res = process_audio_file(wav, "test_ok.wav")
    assert res.quality_classification == "ACCEPTABLE"
    assert len(res.feature_vector) == 38
    assert len(res.waveform_summary["processed"]) > 0
    assert len(res.spectrogram_summary["bands"]) == 48


def test_audio_quality_rejects_short():
    wav = _make_wav(freq=110.0, amp=0.4, duration=1.0)
    res = process_audio_file(wav, "short.wav")
    assert res.quality_classification == "REJECTED"


def test_audio_quality_rejects_silent():
    wav = _make_wav(freq=110.0, amp=0.0001, duration=5.0)
    res = process_audio_file(wav, "silent.wav")
    assert res.quality_classification == "REJECTED"


def test_ml_safeguards_insufficient_baseline_and_rejected():
    res = evaluate_recording_against_baseline(
        feature_vector=[0.0] * 38,
        feature_names=[f"f{i}" for i in range(38)],
        quality_classification="REJECTED",
        baseline_status="ACTIVE",
        baseline_sample_count=5,
        min_samples_required=5,
        feature_mean=[0.0] * 38,
        feature_std=[1.0] * 38,
        model_artifact_path=None,
        recent_anomaly_scores=[],
    )
    assert res.anomaly_score is None
    assert res.category == "REJECTED_AUDIO"

    res2 = evaluate_recording_against_baseline(
        feature_vector=[0.0] * 38,
        feature_names=[f"f{i}" for i in range(38)],
        quality_classification="ACCEPTABLE",
        baseline_status="BUILDING",
        baseline_sample_count=2,
        min_samples_required=5,
        feature_mean=None,
        feature_std=None,
        model_artifact_path=None,
        recent_anomaly_scores=[],
    )
    assert res2.anomaly_score is None
    assert res2.category == "INSUFFICIENT_DATA"


def test_isolation_forest_baseline_and_screening(tmp_path):
    vecs = []
    names = []
    for i in range(5):
        wav = _make_wav(freq=110.0 + i * 0.3, amp=0.35, duration=5.0)
        r = process_audio_file(wav, f"b_{i}.wav")
        vecs.append(r.feature_vector)
        names = r.feature_names

    mean, std, path = train_pump_baseline_model(vecs, tmp_path / "model.pkl")

    normal_res = process_audio_file(_make_wav(freq=110.5, amp=0.35, duration=5.0), "normal.wav")
    out_normal = evaluate_recording_against_baseline(
        normal_res.feature_vector, names, "ACCEPTABLE", "ACTIVE", 5, 5, mean, std, path, []
    )
    assert out_normal.anomaly_score is not None

    shifted_res = process_audio_file(_make_wav(freq=450.0, amp=0.7, duration=5.0), "shifted.wav")
    out_shifted = evaluate_recording_against_baseline(
        shifted_res.feature_vector, names, "ACCEPTABLE", "ACTIVE", 5, 5, mean, std, path, []
    )
    assert out_shifted.anomaly_score is not None
    assert out_shifted.anomaly_score > out_normal.anomaly_score
