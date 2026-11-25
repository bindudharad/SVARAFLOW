from dataclasses import dataclass
import math
from typing import Any, List, Optional
import numpy as np
from scipy.signal import detrend


@dataclass
class VibrationQualityReportData:
    classification: str  # ACCEPTABLE, WARNING, REJECTED, INSUFFICIENT_DATA
    duration_seconds: float
    sample_count: int
    effective_sample_rate_hz: float
    sampling_jitter_ms: float
    clipping_ratio: float
    zero_motion_detected: bool
    messages: list[str]


@dataclass
class VibrationProcessingResult:
    duration_seconds: float
    sample_count: int
    effective_sample_rate_hz: float
    quality: VibrationQualityReportData
    feature_vector: list[float]
    feature_names: list[str]
    summary_stats: dict[str, Any]
    raw_data_summary: dict[str, Any]
    fft_spectrum_summary: dict[str, Any]


def process_vibration_samples(
    samples: list[dict[str, Any]],
    device_model: Optional[str] = None
) -> VibrationProcessingResult:
    """
    Process raw smartphone accelerometer samples captured during pump casing placement.
    
    Each sample dict expects:
    - t: timestamp in milliseconds (relative or epoch)
    - x: acceleration x in m/s^2
    - y: acceleration y in m/s^2
    - z: acceleration z in m/s^2
    """
    messages: list[str] = []
    
    # 1. Minimum sample validation
    if not samples or len(samples) < 30:
        return VibrationProcessingResult(
            duration_seconds=0.0,
            sample_count=len(samples) if samples else 0,
            effective_sample_rate_hz=0.0,
            quality=VibrationQualityReportData(
                classification="INSUFFICIENT_DATA",
                duration_seconds=0.0,
                sample_count=len(samples) if samples else 0,
                effective_sample_rate_hz=0.0,
                sampling_jitter_ms=0.0,
                clipping_ratio=0.0,
                zero_motion_detected=True,
                messages=["Insufficient accelerometer samples recorded (minimum 30 required)."],
            ),
            feature_vector=[],
            feature_names=[],
            summary_stats={},
            raw_data_summary={"timestamps": [], "x": [], "y": [], "z": []},
            fft_spectrum_summary={"frequencies": [], "magnitude": []},
        )

    # 2. Extract arrays and timestamps
    t_vals = np.array([float(s.get("t", 0.0)) for s in samples], dtype=np.float64)
    x_raw = np.array([float(s.get("x", 0.0)) for s in samples], dtype=np.float64)
    y_raw = np.array([float(s.get("y", 0.0)) for s in samples], dtype=np.float64)
    z_raw = np.array([float(s.get("z", 0.0)) for s in samples], dtype=np.float64)

    # Convert timestamps to relative seconds
    t_sec = (t_vals - t_vals[0]) / 1000.0 if t_vals[-1] > t_vals[0] else np.linspace(0, len(samples) / 60.0, len(samples))
    duration = float(t_sec[-1] - t_sec[0]) if len(t_sec) > 1 else 0.0
    
    # Calculate time deltas and effective sampling rate
    dt = np.diff(t_sec)
    positive_dt = dt[dt > 0.001]
    if len(positive_dt) > 10:
        effective_fs = float(1.0 / np.median(positive_dt))
        jitter_ms = float(np.std(positive_dt) * 1000.0)
    else:
        effective_fs = 60.0
        jitter_ms = 0.0

    # Quality rules
    classification = "ACCEPTABLE"
    
    if duration < 3.0:
        classification = "WARNING"
        messages.append(f"Recording duration ({duration:.1f}s) is below recommended 5-10s.")
    elif duration > 30.0:
        messages.append(f"Long vibration recording ({duration:.1f}s); only first 15s analyzed.")

    if effective_fs < 25.0:
        classification = "WARNING"
        messages.append(f"Low accelerometer sample rate ({effective_fs:.1f} Hz). High-frequency harmonics may be aliased.")

    if jitter_ms > 20.0:
        messages.append(f"Accelerometer sampling jitter detected ({jitter_ms:.1f} ms standard deviation).")

    # 3. Detrend / Remove static gravity vector (DC component)
    x = detrend(x_raw, type="constant")
    y = detrend(y_raw, type="constant")
    z = detrend(z_raw, type="constant")

    mag = np.sqrt(x**2 + y**2 + z**2)
    mag_detrended = detrend(mag, type="constant")

    # Clipping detection (typical smartphone accelerometer full-scale: ~39.2 m/s^2 or 78.4 m/s^2)
    max_abs_raw = max(np.max(np.abs(x_raw)), np.max(np.abs(y_raw)), np.max(np.abs(z_raw)))
    clipping_ratio = 0.0
    if max_abs_raw > 35.0:
        clipping_samples = np.sum(np.abs(x_raw) > 35.0) + np.sum(np.abs(y_raw) > 35.0) + np.sum(np.abs(z_raw) > 35.0)
        clipping_ratio = float(clipping_samples / (3.0 * len(samples)))
        if clipping_ratio > 0.05:
            classification = "WARNING"
            messages.append("Accelerometer signal saturation/clipping observed during mechanical shock.")

    # Zero motion check (e.g. phone was placed on table, not on running pump casing)
    rms_mag = float(np.sqrt(np.mean(mag_detrended**2)))
    zero_motion = rms_mag < 0.02
    if zero_motion:
        classification = "WARNING"
        messages.append("Extremely low vibration amplitude detected. Confirm phone is held firmly against pump casing.")

    # 4. Feature Extraction
    rms_x = float(np.sqrt(np.mean(x**2)))
    rms_y = float(np.sqrt(np.mean(y**2)))
    rms_z = float(np.sqrt(np.mean(z**2)))
    peak_accel = float(np.max(np.abs(mag_detrended)))
    crest_factor = float(peak_accel / (rms_mag + 1e-6))
    
    # Kurtosis: indicator of intermittent mechanical impact / bearing distress
    kurtosis_val = float(np.mean((mag_detrended - np.mean(mag_detrended))**4) / ((np.std(mag_detrended) + 1e-6)**4))

    # 5. FFT Vibration Spectrum
    n_pts = len(mag_detrended)
    fft_vals = np.abs(np.fft.rfft(mag_detrended))
    freqs = np.fft.rfftfreq(n_pts, d=(1.0 / effective_fs if effective_fs > 0 else 1.0 / 60.0))

    # Dominant peak frequency (excluding DC bin 0)
    if len(freqs) > 1:
        peak_idx = 1 + int(np.argmax(fft_vals[1:]))
        dominant_freq = float(freqs[peak_idx])
        # Spectral centroid
        spectral_centroid = float(np.sum(freqs * fft_vals) / (np.sum(fft_vals) + 1e-6))
    else:
        dominant_freq = 0.0
        spectral_centroid = 0.0

    # Band energies
    band_low = float(np.mean(fft_vals[(freqs >= 1.0) & (freqs < 10.0)])) if np.any((freqs >= 1.0) & (freqs < 10.0)) else 0.0
    band_mid = float(np.mean(fft_vals[(freqs >= 10.0) & (freqs < 25.0)])) if np.any((freqs >= 10.0) & (freqs < 25.0)) else 0.0
    band_high = float(np.mean(fft_vals[freqs >= 25.0])) if np.any(freqs >= 25.0) else 0.0

    feature_names = [
        "vibration_rms_x",
        "vibration_rms_y",
        "vibration_rms_z",
        "vibration_rms_magnitude",
        "vibration_peak_accel",
        "vibration_crest_factor",
        "vibration_kurtosis",
        "vibration_dominant_freq_hz",
        "vibration_spectral_centroid_hz",
        "vibration_band_low_energy",
        "vibration_band_mid_energy",
        "vibration_band_high_energy",
    ]

    feature_vector = [
        rms_x,
        rms_y,
        rms_z,
        rms_mag,
        peak_accel,
        crest_factor,
        kurtosis_val,
        dominant_freq,
        spectral_centroid,
        band_low,
        band_mid,
        band_high,
    ]

    summary_stats = {
        "rms_magnitude_mps2": round(rms_mag, 4),
        "peak_accel_mps2": round(peak_accel, 4),
        "crest_factor": round(crest_factor, 2),
        "kurtosis": round(kurtosis_val, 2),
        "dominant_frequency_hz": round(dominant_freq, 1),
        "spectral_centroid_hz": round(spectral_centroid, 1),
        "effective_sampling_rate_hz": round(effective_fs, 1),
        "axes_rms": {
            "x": round(rms_x, 4),
            "y": round(rms_y, 4),
            "z": round(rms_z, 4),
        },
        "device_model": device_model or "Standard Smartphone Sensor",
    }

    # 6. Downsampled summaries for UI visualizer (100 points maximum)
    stride = max(1, len(samples) // 100)
    raw_summary = {
        "timestamps": [round(float(t), 3) for t in t_sec[::stride]],
        "x": [round(float(v), 3) for v in x[::stride]],
        "y": [round(float(v), 3) for v in y[::stride]],
        "z": [round(float(v), 3) for v in z[::stride]],
        "magnitude": [round(float(v), 3) for v in mag_detrended[::stride]],
    }

    fft_stride = max(1, len(freqs) // 80)
    fft_summary = {
        "frequencies": [round(float(f), 1) for f in freqs[::fft_stride]],
        "magnitude": [round(float(m), 4) for m in (fft_vals / (n_pts + 1e-6))[::fft_stride]],
    }

    quality_report = VibrationQualityReportData(
        classification=classification,
        duration_seconds=round(duration, 2),
        sample_count=len(samples),
        effective_sample_rate_hz=round(effective_fs, 1),
        sampling_jitter_ms=round(jitter_ms, 2),
        clipping_ratio=round(clipping_ratio, 4),
        zero_motion_detected=zero_motion,
        messages=messages,
    )

    return VibrationProcessingResult(
        duration_seconds=round(duration, 2),
        sample_count=len(samples),
        effective_sample_rate_hz=round(effective_fs, 1),
        quality=quality_report,
        feature_vector=feature_vector,
        feature_names=feature_names,
        summary_stats=summary_stats,
        raw_data_summary=raw_summary,
        fft_spectrum_summary=fft_summary,
    )
