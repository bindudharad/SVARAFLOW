# Audio & Vibration Ingestion API — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/api/routes/inspections.py`  

---

## 1. Dual-Sensor Upload & Screening Endpoint

`POST /api/audio/upload`

**Authorization:** Requires authenticated token (`FIELD_TECHNICIAN`, `MAINTENANCE_LEAD`, or `ADMINISTRATOR`).  
**Content-Type:** `multipart/form-data`

### Request Parameters (Form Data)
| Field | Type | Required | Description |
|---|---|---|---|
| `file` | Binary | Yes | Audio file (`.wav`, `.webm`, `.mp3`, `.m4a`). Maximum 25 MB. |
| `pump_id` | Integer | Yes | Target pump asset ID. |
| `operating_state` | String | No | Default `RUNNING_NORMAL`. |
| `recording_distance_m`| Float | No | Distance from pump in meters (default 1.0). |
| `recording_orientation`| String | No | Default `Front casing`. |
| `device_info` | String | No | Device user-agent / phone model string. |
| `notes` | String | No | Operator observational notes. |
| `idempotency_key` | String | No | Client UUID for offline sync de-duplication. |
| `is_post_repair` | Boolean | No | True if captured following a maintenance repair. |
| `work_order_id` | Integer | No | Associated work order ID if post-repair. |
| `vibration_data` | String | No | JSON string serialized array of accelerometer samples (`[{t, x, y, z}]`). |

### Processing Flow Executed
1. **Idempotency Guard:** If `idempotency_key` already exists in database, returns the existing inspection record immediately without reprocessing.
2. **Audio Processing:** Resamples to 22.05 kHz mono WAV, evaluates quality metrics, extracts 38 Librosa features, computes waveform and Log-Mel spectrogram matrices, and saves files.
3. **Vibration Processing:** If `vibration_data` is provided, assesses sampling rate and jitter, detrends DC gravity, computes 12 vibration features and FFT spectrum.
4. **Hybrid Screening:** Runs Isolation Forest and sensor fusion; evaluates community impact priority; updates pump status.
5. **Database Transaction:** Commits `Inspection`, `AudioRecording`, `RecordingQualityReport`, `ExtractedFeature`, `VibrationRecording`, `AnomalyEvent`, and `PriorityAssessment` atomically.

### Response (`201 Created`)
Returns complete nested `InspectionOut` schema containing audio quality report, vibration quality report, extracted features, anomaly screening event, and priority assessment.

---

## 2. Audio Streaming Endpoint

`GET /api/audio/{id}/file`

**Query Parameters:**
- `variant`: `original` (raw uploaded format) or `processed` (standardized 22.05 kHz mono WAV, default).

**Response (`200 OK`):**
Binary audio stream with appropriate `Content-Type: audio/wav` header supporting browser streaming and range requests.
