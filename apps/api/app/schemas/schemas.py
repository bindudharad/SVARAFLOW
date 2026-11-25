from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & Users ---
class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)
    role: str = "FIELD_TECHNICIAN"
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    phone: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserRoleUpdate(BaseModel):
    role: str
    is_active: Optional[bool] = None


# --- Pump Assets ---
class PumpAssetCreate(BaseModel):
    pump_code: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=150)
    location: str = Field(..., min_length=2, max_length=255)
    gps_lat: Optional[float] = None
    gps_lng: Optional[float] = None
    pump_type: str = Field(..., min_length=2, max_length=100)
    installation_date: Optional[str] = None
    operating_state: str = "RUNNING_NORMAL"
    description: Optional[str] = None
    households_dependent: int = Field(default=0, ge=0)
    has_backup_storage: bool = False
    storage_buffer_hours: float = Field(default=0.0, ge=0.0)
    assigned_technician_id: Optional[int] = None
    status: str = "MONITORING"


class PumpAssetUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    gps_lat: Optional[float] = None
    gps_lng: Optional[float] = None
    pump_type: Optional[str] = None
    installation_date: Optional[str] = None
    operating_state: Optional[str] = None
    description: Optional[str] = None
    households_dependent: Optional[int] = Field(default=None, ge=0)
    has_backup_storage: Optional[bool] = None
    storage_buffer_hours: Optional[float] = Field(default=None, ge=0.0)
    assigned_technician_id: Optional[int] = None
    status: Optional[str] = None


class PumpAssetOut(BaseModel):
    id: int
    pump_code: str
    name: str
    location: str
    gps_lat: Optional[float] = None
    gps_lng: Optional[float] = None
    pump_type: str
    installation_date: Optional[str] = None
    operating_state: str
    description: Optional[str] = None
    households_dependent: int
    has_backup_storage: bool
    storage_buffer_hours: float
    last_maintenance_date: Optional[datetime] = None
    assigned_technician_id: Optional[int] = None
    status: str
    is_demo_data: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Quality, Features, Audio, Inspections ---
class QualityReportOut(BaseModel):
    id: int
    classification: str
    duration_seconds: float
    rms_energy: float
    peak_amplitude: float
    clipping_ratio: float
    silence_ratio: float
    estimated_snr_db: Optional[float] = None
    noise_floor_rms: Optional[float] = None
    messages: list[str]

    model_config = {"from_attributes": True}


class ExtractedFeatureOut(BaseModel):
    id: int
    feature_vector: list[float]
    feature_names: list[str]
    summary_stats: dict[str, Any]
    segment_count: int
    extractor_version: str

    model_config = {"from_attributes": True}


class VibrationQualityReportOut(BaseModel):
    id: int
    classification: str
    duration_seconds: float
    sample_count: int
    effective_sample_rate_hz: float
    sampling_jitter_ms: float
    clipping_ratio: float
    zero_motion_detected: bool
    messages: list[str]

    model_config = {"from_attributes": True}


class ExtractedVibrationFeatureOut(BaseModel):
    id: int
    feature_vector: list[float]
    feature_names: list[str]
    summary_stats: dict[str, Any]
    extractor_version: str

    model_config = {"from_attributes": True}


class VibrationRecordingOut(BaseModel):
    id: int
    inspection_id: int
    device_model: Optional[str] = None
    sampling_rate_hz: Optional[float] = None
    duration_seconds: Optional[float] = None
    sample_count: Optional[int] = None
    raw_data_summary: Optional[dict[str, Any]] = None
    fft_spectrum_summary: Optional[dict[str, Any]] = None
    is_approved_for_baseline: bool
    is_synthetic_demo: bool = False
    quality_report: Optional[VibrationQualityReportOut] = None
    extracted_features: Optional[ExtractedVibrationFeatureOut] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AudioRecordingOut(BaseModel):
    id: int
    inspection_id: int
    original_filename: str
    mime_type: Optional[str] = None
    file_size_bytes: int
    duration_seconds: Optional[float] = None
    sample_rate: Optional[int] = None
    channels: int
    is_approved_for_baseline: bool
    is_synthetic_demo: bool
    waveform_summary: Optional[dict[str, Any]] = None
    spectrogram_summary: Optional[dict[str, Any]] = None
    quality_report: Optional[QualityReportOut] = None
    extracted_features: Optional[ExtractedFeatureOut] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AnomalyEventOut(BaseModel):
    id: int
    pump_id: int
    inspection_id: int
    baseline_version_id: Optional[int] = None
    anomaly_score: Optional[float] = None
    audio_anomaly_score: Optional[float] = None
    vibration_anomaly_score: Optional[float] = None
    category: str
    modality_status: Optional[str] = "DUAL_MODALITY"
    confidence_level: Optional[str] = "HIGH"
    fusion_method: Optional[str] = "weighted_sensor_fusion"
    baseline_sample_count: int
    model_version: str
    recording_quality: str
    reliability_indicator: str
    explanation: str
    feature_deviations: dict[str, Any]
    recommended_action: str
    is_repeated_deviation: bool
    is_demo_data: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class InspectionCreate(BaseModel):
    pump_id: int
    operating_state: str = "RUNNING_NORMAL"
    recording_distance_m: float = Field(default=1.0, gt=0.0, le=50.0)
    recording_orientation: str = "Front casing"
    device_info: Optional[str] = None
    notes: Optional[str] = None
    idempotency_key: Optional[str] = None
    is_post_repair: bool = False
    work_order_id: Optional[int] = None


class InspectionOut(BaseModel):
    id: int
    idempotency_key: Optional[str] = None
    pump_id: int
    technician_id: int
    recorded_at: datetime
    operating_state: str
    recording_distance_m: float
    recording_orientation: str
    device_info: Optional[str] = None
    notes: Optional[str] = None
    is_post_repair: bool
    work_order_id: Optional[int] = None
    is_demo_data: bool
    audio_recording: Optional[AudioRecordingOut] = None
    vibration_recording: Optional[VibrationRecordingOut] = None
    anomaly_event: Optional[AnomalyEventOut] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Baselines ---
class BaselineApproveRequest(BaseModel):
    recording_ids: list[int] = Field(..., min_length=1)
    approval_notes: Optional[str] = None
    min_samples_required: Optional[int] = Field(default=None, ge=3, le=30)


class BaselineVersionOut(BaseModel):
    id: int
    version_number: int
    sample_recording_ids: list[int]
    device_model: Optional[str] = None
    approval_notes: Optional[str] = None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AcousticBaselineOut(BaseModel):
    id: int
    pump_id: int
    status: str
    active_version_id: Optional[int] = None
    approved_sample_count: int
    min_samples_required: int
    versions: list[BaselineVersionOut] = []
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Priority ---
class PriorityAssessmentOut(BaseModel):
    id: int
    pump_id: int
    anomaly_event_id: Optional[int] = None
    priority_score: float
    priority_level: str
    factor_breakdown: dict[str, Any]
    weights_used: dict[str, float]
    recommended_action: str
    is_demo_data: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Work Orders & Maintenance ---
class WorkOrderCreate(BaseModel):
    pump_id: int
    anomaly_event_id: Optional[int] = None
    priority: str = "MEDIUM PRIORITY"
    assigned_technician_id: Optional[int] = None
    reason: str = Field(..., min_length=5)
    instructions: Optional[str] = None
    due_date: Optional[datetime] = None


class WorkOrderUpdate(BaseModel):
    priority: Optional[str] = None
    status: Optional[str] = None
    assigned_technician_id: Optional[int] = None
    reason: Optional[str] = None
    instructions: Optional[str] = None
    due_date: Optional[datetime] = None


class WorkOrderAssignRequest(BaseModel):
    technician_id: int
    instructions: Optional[str] = None


class WorkOrderCompleteRequest(BaseModel):
    physical_observations: str = Field(..., min_length=5)
    confirmed_cause: str = Field(..., min_length=3)
    work_performed: str = Field(..., min_length=5)
    parts_replaced: Optional[str] = None
    technician_comments: Optional[str] = None


class WorkOrderVerifyRequest(BaseModel):
    post_repair_inspection_id: int
    issue_resolved: bool
    verification_notes: Optional[str] = None
    recalibration_recommended: bool = False


class MaintenanceRecordOut(BaseModel):
    id: int
    work_order_id: int
    technician_id: int
    inspection_date: datetime
    physical_observations: str
    confirmed_cause: str
    work_performed: str
    parts_replaced: Optional[str] = None
    technician_comments: Optional[str] = None
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class TechnicianVerificationOut(BaseModel):
    id: int
    work_order_id: int
    verified_by_id: int
    pre_repair_inspection_id: Optional[int] = None
    post_repair_inspection_id: int
    issue_resolved: bool
    feature_comparison: dict[str, Any]
    verification_notes: Optional[str] = None
    recalibration_recommended: bool
    verified_at: datetime

    model_config = {"from_attributes": True}


class WorkOrderOut(BaseModel):
    id: int
    work_order_code: str
    pump_id: int
    anomaly_event_id: Optional[int] = None
    created_by_id: int
    assigned_technician_id: Optional[int] = None
    priority: str
    status: str
    reason: str
    instructions: Optional[str] = None
    due_date: Optional[datetime] = None
    is_demo_data: bool
    maintenance_record: Optional[MaintenanceRecordOut] = None
    verification: Optional[TechnicianVerificationOut] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Settings, Notifications, Audit Logs ---
class SettingUpdate(BaseModel):
    value: Any
    description: Optional[str] = None
