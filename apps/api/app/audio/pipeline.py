from dataclasses import dataclass
import io
from pathlib import Path
from typing import Any

import librosa
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf

from app.core.config import get_settings

settings = get_settings()


@dataclass
class AudioProcessingResult:
    duration_seconds: float
    original_sample_rate: int
    original_channels: int
    processed_sample_rate: int
    processed_wav_bytes: bytes
    quality_classification: str
    rms_energy: float
    peak_amplitude: float
    clipping_ratio: float
    silence_ratio: float
    estimated_snr_db: float
    noise_floor_rms: float
    quality_messages: list[str]
    feature_vector: list[float]
    feature_names: list[str]
    summary_stats: dict[str, Any]
    segment_count: int
    waveform_summary: dict[str, Any]
    spectrogram_summary: dict[str, Any]


def _load_audio_bytes(file_bytes: bytes, filename: str) -> tuple[np.ndarray, int, int]:
    """Load audio from WAV/FLAC/OGG via soundfile, or fallback to pydub/librosa for MP3/M4A/WebM."""
    buf = io.BytesIO(file_bytes)
    try:
        data, sr = sf.read(buf, always_2d=True)
        channels = data.shape[1]
        mono = np.mean(data, axis=1).astype(np.float32)
        return mono, int(sr), int(channels)
    except Exception:
        pass

    # Fallback via pydub (requires ffmpeg for m4a/webm/mp3 in some environments)
    try:
        from pydub import AudioSegment

        ext = Path(filename).suffix.lstrip(".").lower() or "webm"
        segment = AudioSegment.from_file(io.BytesIO(file_bytes), format=ext)
        channels = segment.channels
        sr = segment.frame_rate
        samples = np.array(segment.get_array_of_samples(), dtype=np.float32)
        if channels > 1:
            samples = samples.reshape((-1, channels)).mean(axis=1)
        max_val = float(1 << (8 * segment.sample_width - 1))
        mono = (samples / max_val).astype(np.float32)
        return mono, int(sr), int(channels)
    except Exception as exc:
        raise ValueError(
            f"Unsupported or unreadable audio format for '{filename}'. "
            "Ensure valid WAV, MP3, M4A, or WebM audio (ffmpeg may be required for compressed formats)."
        ) from exc


def _highpass_filter(y: np.ndarray, sr: int, cutoff_hz: float = 35.0) -> np.ndarray:
    """Gentle high-pass filter to remove DC offset and handling rumble while preserving pump frequencies."""
    if len(y) < 32:
        return y
    nyq = 0.5 * sr
    norm_cutoff = min(max(cutoff_hz / nyq, 0.001), 0.99)
    sos = butter(2, norm_cutoff, btype="highpass", output="sos")
    return sosfilt(sos, y).astype(np.float32)


def _downsample_waveform(y: np.ndarray, num_points: int = 360) -> list[float]:
    if len(y) == 0:
        return []
    if len(y) <= num_points:
        return [round(float(v), 5) for v in y]
    indices = np.linspace(0, len(y) - 1, num_points, dtype=int)
    return [round(float(y[i]), 5) for i in indices]


def _assess_quality(y_orig: np.ndarray, sr: int) -> dict[str, Any]:
    duration = float(len(y_orig) / sr) if sr > 0 else 0.0
    if len(y_orig) == 0 or duration <= 0.0:
        return {
            "classification": "REJECTED",
            "duration_seconds": 0.0,
            "rms_energy": 0.0,
            "peak_amplitude": 0.0,
            "clipping_ratio": 0.0,
            "silence_ratio": 1.0,
            "estimated_snr_db": 0.0,
            "noise_floor_rms": 0.0,
            "messages": ["Audio is empty or silent.", "Recording should be repeated."],
        }

    rms_energy = float(np.sqrt(np.mean(np.square(y_orig))))
    peak_amplitude = float(np.max(np.abs(y_orig)))
    clipping_ratio = float(np.mean(np.abs(y_orig) >= 0.985))

    frame_length = max(int(0.05 * sr), 256)
    hop_length = max(frame_length // 2, 128)
    frame_rms = librosa.feature.rms(y=y_orig, frame_length=frame_length, hop_length=hop_length)[0]
    silence_ratio = float(np.mean(frame_rms < 0.004))

    noise_floor_rms = float(np.percentile(frame_rms, 10)) if len(frame_rms) > 0 else 0.0
    signal_rms = float(np.percentile(frame_rms, 90)) if len(frame_rms) > 0 else rms_energy
    if rms_energy >= 0.02 and silence_ratio < 0.2:
        # Steady-state running pump has continuous sound; SNR measured against ambient noise floor (0.002)
        estimated_snr_db = float(20.0 * np.log10(max(signal_rms, 0.002) / 0.002))
    elif noise_floor_rms > 1e-7:
        estimated_snr_db = float(20.0 * np.log10(max(signal_rms, 1e-7) / noise_floor_rms))
    else:
        estimated_snr_db = 40.0 if signal_rms > 0.005 else 0.0

    messages: list[str] = []
    classification = "ACCEPTABLE"

    if duration < settings.MIN_RECORDING_DURATION_SEC:
        classification = "REJECTED"
        messages.append(
            f"Recording is too short ({duration:.1f}s). Minimum required is {settings.MIN_RECORDING_DURATION_SEC:.0f}s."
        )
    elif duration < 6.0:
        if classification == "ACCEPTABLE":
            classification = "WARNING"
        messages.append(
            f"Recording is shorter than the recommended {settings.RECOMMENDED_DURATION_SEC:.0f}s protocol ({duration:.1f}s)."
        )

    if rms_energy < 0.002 or silence_ratio > 0.85:
        classification = "REJECTED"
        messages.append("Audio is silent or microphone input level is too low.")

    if clipping_ratio > 0.05:
        classification = "REJECTED"
        messages.append(f"Audio is heavily clipped ({clipping_ratio * 100:.1f}% saturated samples).")
    elif clipping_ratio > 0.01:
        if classification == "ACCEPTABLE":
            classification = "WARNING"
        messages.append("Minor signal clipping detected; try holding smartphone slightly further from pump.")

    if estimated_snr_db < 4.0 and silence_ratio < 0.85:
        if classification == "ACCEPTABLE":
            classification = "WARNING"
        messages.append("High background noise or low signal-to-noise contrast detected.")

    if classification == "REJECTED":
        messages.append("Recording should be repeated under quieter, standardized conditions.")
    elif not messages:
        messages.append("Recording quality meets standardized capture criteria.")

    return {
        "classification": classification,
        "duration_seconds": round(duration, 3),
        "rms_energy": round(rms_energy, 6),
        "peak_amplitude": round(peak_amplitude, 6),
        "clipping_ratio": round(clipping_ratio, 6),
        "silence_ratio": round(silence_ratio, 6),
        "estimated_snr_db": round(estimated_snr_db, 2),
        "noise_floor_rms": round(noise_floor_rms, 6),
        "messages": messages,
    }


def _extract_features(y: np.ndarray, sr: int) -> tuple[list[float], list[str], dict[str, Any], int]:
    """Extract segment-aggregated acoustic features using Librosa."""
    segment_samples = max(int(1.0 * sr), 2048)
    hop_samples = max(segment_samples // 2, 1024)
    segments = []
    if len(y) <= segment_samples:
        segments = [y]
    else:
        for start in range(0, len(y) - segment_samples + 1, hop_samples):
            segments.append(y[start : start + segment_samples])

    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    centroid = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
    bandwidth = librosa.feature.spectral_bandwidth(y=y, sr=sr)[0]
    rolloff = librosa.feature.spectral_rolloff(y=y, sr=sr)[0]
    zcr = librosa.feature.zero_crossing_rate(y=y)[0]
    rms = librosa.feature.rms(y=y)[0]
    flatness = librosa.feature.spectral_flatness(y=y)[0]

    feature_vector: list[float] = []
    feature_names: list[str] = []

    for i in range(13):
        feature_vector.append(float(np.mean(mfcc[i])))
        feature_names.append(f"mfcc_{i + 1}_mean")
        feature_vector.append(float(np.std(mfcc[i])))
        feature_names.append(f"mfcc_{i + 1}_std")

    stats_pairs = [
        ("spectral_centroid", centroid),
        ("spectral_bandwidth", bandwidth),
        ("spectral_rolloff", rolloff),
        ("zero_crossing_rate", zcr),
        ("rms_energy", rms),
        ("spectral_flatness", flatness),
    ]
    for name, arr in stats_pairs:
        feature_vector.append(float(np.mean(arr)))
        feature_names.append(f"{name}_mean")
        feature_vector.append(float(np.std(arr)))
        feature_names.append(f"{name}_std")

    summary_stats = {
        "spectral_centroid_hz": round(float(np.mean(centroid)), 2),
        "spectral_bandwidth_hz": round(float(np.mean(bandwidth)), 2),
        "spectral_rolloff_hz": round(float(np.mean(rolloff)), 2),
        "zero_crossing_rate": round(float(np.mean(zcr)), 5),
        "rms_energy": round(float(np.mean(rms)), 5),
        "spectral_flatness": round(float(np.mean(flatness)), 5),
        "mfcc_means": [round(float(np.mean(mfcc[i])), 3) for i in range(13)],
        "segment_count": len(segments),
    }
    return [round(v, 6) for v in feature_vector], feature_names, summary_stats, len(segments)


def _compute_spectrogram(y: np.ndarray, sr: int, n_mels: int = 48, max_frames: int = 64) -> dict[str, Any]:
    if len(y) == 0:
        return {"bands": [], "time_frames": 0, "min_db": -80.0, "max_db": 0.0}
    mel = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=n_mels, fmax=sr // 2)
    log_mel = librosa.power_to_db(mel, ref=np.max)
    if log_mel.shape[1] > max_frames:
        idx = np.linspace(0, log_mel.shape[1] - 1, max_frames, dtype=int)
        log_mel = log_mel[:, idx]
    return {
        "bands": [[round(float(val), 2) for val in row] for row in log_mel],
        "n_mels": int(log_mel.shape[0]),
        "time_frames": int(log_mel.shape[1]),
        "min_db": round(float(np.min(log_mel)), 2),
        "max_db": round(float(np.max(log_mel)), 2),
    }


def process_audio_file(file_bytes: bytes, filename: str) -> AudioProcessingResult:
    """Execute the full SVARAFLOW audio preprocessing, quality check, and feature extraction pipeline."""
    mono_orig, orig_sr, orig_channels = _load_audio_bytes(file_bytes, filename)
    quality = _assess_quality(mono_orig, orig_sr)

    target_sr = settings.TARGET_SAMPLE_RATE
    if orig_sr != target_sr and len(mono_orig) > 0:
        y_resampled = librosa.resample(mono_orig, orig_sr=orig_sr, target_sr=target_sr)
    else:
        y_resampled = mono_orig.copy()

    # Remove DC offset & apply gentle high-pass filter
    if len(y_resampled) > 0:
        y_centered = y_resampled - np.mean(y_resampled)
        y_filtered = _highpass_filter(y_centered, target_sr, cutoff_hz=35.0)
        max_abs = float(np.max(np.abs(y_filtered)))
        y_norm = (y_filtered / max_abs * 0.95).astype(np.float32) if max_abs > 1e-6 else y_filtered
    else:
        y_norm = y_resampled

    # Encode processed WAV bytes
    wav_buf = io.BytesIO()
    sf.write(wav_buf, y_norm, target_sr, format="WAV", subtype="PCM_16")
    processed_wav_bytes = wav_buf.getvalue()

    feature_vector, feature_names, summary_stats, segment_count = _extract_features(y_norm, target_sr)
    waveform_summary = {
        "original": _downsample_waveform(mono_orig, 360),
        "processed": _downsample_waveform(y_norm, 360),
        "duration_seconds": quality["duration_seconds"],
    }
    spectrogram_summary = _compute_spectrogram(y_norm, target_sr)

    return AudioProcessingResult(
        duration_seconds=quality["duration_seconds"],
        original_sample_rate=orig_sr,
        original_channels=orig_channels,
        processed_sample_rate=target_sr,
        processed_wav_bytes=processed_wav_bytes,
        quality_classification=quality["classification"],
        rms_energy=quality["rms_energy"],
        peak_amplitude=quality["peak_amplitude"],
        clipping_ratio=quality["clipping_ratio"],
        silence_ratio=quality["silence_ratio"],
        estimated_snr_db=quality["estimated_snr_db"],
        noise_floor_rms=quality["noise_floor_rms"],
        quality_messages=quality["messages"],
        feature_vector=feature_vector,
        feature_names=feature_names,
        summary_stats=summary_stats,
        segment_count=segment_count,
        waveform_summary=waveform_summary,
        spectrogram_summary=spectrogram_summary,
    )
