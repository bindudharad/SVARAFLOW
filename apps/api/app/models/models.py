from datetime import datetime, timezone
from enum import Enum as PyEnum
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserRole(str, PyEnum):
    FIELD_TECHNICIAN = "FIELD_TECHNICIAN"
    SYSTEM_OPERATOR = "SYSTEM_OPERATOR"
    MAINTENANCE_LEAD = "MAINTENANCE_LEAD"
    ADMINISTRATOR = "ADMINISTRATOR"


class OperatingState(str, PyEnum):
    RUNNING_NORMAL = "RUNNING_NORMAL"
    RUNNING_UNDER_LOAD = "RUNNING_UNDER_LOAD"
    IDLE = "IDLE"
    STOPPED = "STOPPED"
    INTERMITTENT = "INTERMITTENT"


class AssetStatus(str, PyEnum):
    STABLE = "STABLE"
    MONITORING = "MONITORING"
    INSPECTION_REQUIRED = "INSPECTION_REQUIRED"
    UNDER_MAINTENANCE = "UNDER_MAINTENANCE"
    OFFLINE = "OFFLINE"


class QualityClassification(str, PyEnum):
    ACCEPTABLE = "ACCEPTABLE"
    WARNING = "WARNING"
    REJECTED = "REJECTED"


class BaselineStatus(str, PyEnum):
    NOT_CREATED = "NOT CREATED"
    BUILDING = "BUILDING"
    ACTIVE = "ACTIVE"
    NEEDS_RECALIBRATION = "NEEDS RECALIBRATION"


class AnomalyCategory(str, PyEnum):
    NORMAL = "NORMAL"
    MILD_DEVIATION = "MILD_DEVIATION"
    SIGNIFICANT_DEVIATION = "SIGNIFICANT_DEVIATION"
    INSUFFICIENT_DATA = "INSUFFICIENT_DATA"
    REJECTED_AUDIO = "REJECTED_AUDIO"


class RecommendedAction(str, PyEnum):
    CONTINUE_MONITORING = "CONTINUE MONITORING"
    RE_RECORD = "RE-RECORD"
    INSPECT_PUMP = "INSPECT PUMP"
    BASELINE_INSUFFICIENT = "BASELINE INSUFFICIENT"
    MANUAL_INSPECTION_REQUIRED = "MANUAL INSPECTION REQUIRED"


class PriorityLevel(str, PyEnum):
    HIGH = "HIGH PRIORITY"
    MEDIUM = "MEDIUM PRIORITY"
    LOW = "LOW PRIORITY"
    INSUFFICIENT_EVIDENCE = "INSUFFICIENT EVIDENCE"


class WorkOrderStatus(str, PyEnum):
    OPEN = "OPEN"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN PROGRESS"
    INSPECTION_COMPLETED = "INSPECTION COMPLETED"
    REPAIR_COMPLETED = "REPAIR COMPLETED"
    VERIFIED = "VERIFIED"
    CLOSED = "CLOSED"


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=True)
    permissions = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    users = relationship("User", back_populates="role_obj")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default=UserRole.FIELD_TECHNICIAN.value, nullable=False, index=True)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=True)
    phone = Column(String(40), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    role_obj = relationship("Role", back_populates="users")
    assigned_pumps = relationship("PumpAsset", back_populates="assigned_technician")
    inspections = relationship("Inspection", back_populates="technician")


class PumpAsset(Base):
    __tablename__ = "pump_assets"

    id = Column(Integer, primary_key=True, index=True)
    pump_code = Column(String(50), unique=True, nullable=False, index=True)  # e.g., P-014
    name = Column(String(150), nullable=False)
    location = Column(String(255), nullable=False)
    gps_lat = Column(Float, nullable=True)
    gps_lng = Column(Float, nullable=True)
    pump_type = Column(String(100), nullable=False)
    installation_date = Column(String(50), nullable=True)
    operating_state = Column(String(50), default=OperatingState.RUNNING_NORMAL.value, nullable=False)
    description = Column(Text, nullable=True)
    households_dependent = Column(Integer, default=0, nullable=False)
    has_backup_storage = Column(Boolean, default=False, nullable=False)
    storage_buffer_hours = Column(Float, default=0.0, nullable=False)
    last_maintenance_date = Column(DateTime(timezone=True), nullable=True)
    assigned_technician_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), default=AssetStatus.MONITORING.value, nullable=False, index=True)
    is_demo_data = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    assigned_technician = relationship("User", back_populates="assigned_pumps")
    inspections = relationship("Inspection", back_populates="pump", cascade="all, delete-orphan")
    baseline = relationship("AcousticBaseline", back_populates="pump", uselist=False, cascade="all, delete-orphan")
    anomaly_events = relationship("AnomalyEvent", back_populates="pump", cascade="all, delete-orphan")
    priority_assessments = relationship("PriorityAssessment", back_populates="pump", cascade="all, delete-orphan")
    work_orders = relationship("WorkOrder", back_populates="pump", cascade="all, delete-orphan")


class Inspection(Base):
    __tablename__ = "inspections"

    id = Column(Integer, primary_key=True, index=True)
    idempotency_key = Column(String(128), unique=True, nullable=True, index=True)
    pump_id = Column(Integer, ForeignKey("pump_assets.id"), nullable=False, index=True)
    technician_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    recorded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    operating_state = Column(String(50), nullable=False)
    recording_distance_m = Column(Float, default=1.0, nullable=False)
    recording_orientation = Column(String(100), default="Front casing", nullable=False)
    device_info = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    is_post_repair = Column(Boolean, default=False, nullable=False)
    work_order_id = Column(Integer, ForeignKey("work_orders.id"), nullable=True)
    is_demo_data = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    pump = relationship("PumpAsset", back_populates="inspections")
    technician = relationship("User", back_populates="inspections")
    audio_recording = relationship("AudioRecording", back_populates="inspection", uselist=False, cascade="all, delete-orphan")
    vibration_recording = relationship("VibrationRecording", back_populates="inspection", uselist=False, cascade="all, delete-orphan")
    anomaly_event = relationship("AnomalyEvent", back_populates="inspection", uselist=False, cascade="all, delete-orphan")


class AudioRecording(Base):
    __tablename__ = "audio_recordings"

    id = Column(Integer, primary_key=True, index=True)
    inspection_id = Column(Integer, ForeignKey("inspections.id"), unique=True, nullable=False)
    original_filename = Column(String(255), nullable=False)
    storage_key = Column(String(500), nullable=False)
    processed_storage_key = Column(String(500), nullable=True)
    mime_type = Column(String(100), nullable=True)
    file_size_bytes = Column(Integer, nullable=False)
    duration_seconds = Column(Float, nullable=True)
    sample_rate = Column(Integer, nullable=True)
    channels = Column(Integer, default=1, nullable=False)
    is_approved_for_baseline = Column(Boolean, default=False, nullable=False)
    is_synthetic_demo = Column(Boolean, default=False, nullable=False)
    waveform_summary = Column(JSON, nullable=True)  # Downsampled original & processed waveforms
    spectrogram_summary = Column(JSON, nullable=True)  # Log-Mel spectrogram matrix & axes
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    inspection = relationship("Inspection", back_populates="audio_recording")
    quality_report = relationship("RecordingQualityReport", back_populates="audio_recording", uselist=False, cascade="all, delete-orphan")
    extracted_features = relationship("ExtractedFeature", back_populates="audio_recording", uselist=False, cascade="all, delete-orphan")


class RecordingQualityReport(Base):
    __tablename__ = "recording_quality_reports"

    id = Column(Integer, primary_key=True, index=True)
    audio_recording_id = Column(Integer, ForeignKey("audio_recordings.id"), unique=True, nullable=False)
    classification = Column(String(30), nullable=False, index=True)  # ACCEPTABLE, WARNING, REJECTED
    duration_seconds = Column(Float, nullable=False)
    rms_energy = Column(Float, nullable=False)
    peak_amplitude = Column(Float, nullable=False)
    clipping_ratio = Column(Float, nullable=False)
    silence_ratio = Column(Float, nullable=False)
    estimated_snr_db = Column(Float, nullable=True)
    noise_floor_rms = Column(Float, nullable=True)
    messages = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    audio_recording = relationship("AudioRecording", back_populates="quality_report")


class ExtractedFeature(Base):
    __tablename__ = "extracted_features"

    id = Column(Integer, primary_key=True, index=True)
    audio_recording_id = Column(Integer, ForeignKey("audio_recordings.id"), unique=True, nullable=False)
    feature_vector = Column(JSON, nullable=False)  # Ordered numeric vector for Isolation Forest
    feature_names = Column(JSON, nullable=False)
    summary_stats = Column(JSON, nullable=False)  # Human-readable stats (MFCC means, centroid, etc.)
    segment_count = Column(Integer, default=1, nullable=False)
    extractor_version = Column(String(50), default="librosa-v1", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    audio_recording = relationship("AudioRecording", back_populates="extracted_features")


class VibrationRecording(Base):
    __tablename__ = "vibration_recordings"

    id = Column(Integer, primary_key=True, index=True)
    inspection_id = Column(Integer, ForeignKey("inspections.id"), unique=True, nullable=False)
    device_model = Column(String(100), default="Smartphone Accelerometer", nullable=True)
    sampling_rate_hz = Column(Float, nullable=True)
    duration_seconds = Column(Float, nullable=True)
    sample_count = Column(Integer, nullable=True)
    raw_data_summary = Column(JSON, nullable=True)  # Downsampled X, Y, Z, magnitude traces & timestamps
    fft_spectrum_summary = Column(JSON, nullable=True)  # Dominant frequency spectrum
    is_approved_for_baseline = Column(Boolean, default=False, nullable=False)
    is_synthetic_demo = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    inspection = relationship("Inspection", back_populates="vibration_recording")
    quality_report = relationship("VibrationQualityReport", back_populates="vibration_recording", uselist=False, cascade="all, delete-orphan")
    extracted_features = relationship("ExtractedVibrationFeature", back_populates="vibration_recording", uselist=False, cascade="all, delete-orphan")


class VibrationQualityReport(Base):
    __tablename__ = "vibration_quality_reports"

    id = Column(Integer, primary_key=True, index=True)
    vibration_recording_id = Column(Integer, ForeignKey("vibration_recordings.id"), unique=True, nullable=False)
    classification = Column(String(30), nullable=False, index=True)  # ACCEPTABLE, WARNING, REJECTED, INSUFFICIENT_DATA
    duration_seconds = Column(Float, nullable=False)
    sample_count = Column(Integer, nullable=False)
    effective_sample_rate_hz = Column(Float, nullable=False)
    sampling_jitter_ms = Column(Float, nullable=False)
    clipping_ratio = Column(Float, nullable=False)
    zero_motion_detected = Column(Boolean, default=False, nullable=False)
    messages = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    vibration_recording = relationship("VibrationRecording", back_populates="quality_report")


class ExtractedVibrationFeature(Base):
    __tablename__ = "extracted_vibration_features"

    id = Column(Integer, primary_key=True, index=True)
    vibration_recording_id = Column(Integer, ForeignKey("vibration_recordings.id"), unique=True, nullable=False)
    feature_vector = Column(JSON, nullable=False)
    feature_names = Column(JSON, nullable=False)
    summary_stats = Column(JSON, nullable=False)
    extractor_version = Column(String(50), default="accelerometer-fft-v1", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    vibration_recording = relationship("VibrationRecording", back_populates="extracted_features")


class AcousticBaseline(Base):
    __tablename__ = "acoustic_baselines"

    id = Column(Integer, primary_key=True, index=True)
    pump_id = Column(Integer, ForeignKey("pump_assets.id"), unique=True, nullable=False)
    status = Column(String(40), default=BaselineStatus.NOT_CREATED.value, nullable=False)
    active_version_id = Column(Integer, nullable=True)
    approved_sample_count = Column(Integer, default=0, nullable=False)
    min_samples_required = Column(Integer, default=5, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    pump = relationship("PumpAsset", back_populates="baseline")
    versions = relationship("BaselineVersion", back_populates="baseline", cascade="all, delete-orphan")


class BaselineVersion(Base):
    __tablename__ = "baseline_versions"

    id = Column(Integer, primary_key=True, index=True)
    baseline_id = Column(Integer, ForeignKey("acoustic_baselines.id"), nullable=False, index=True)
    version_number = Column(Integer, nullable=False)
    sample_recording_ids = Column(JSON, default=list, nullable=False)
    feature_mean = Column(JSON, nullable=False)
    feature_std = Column(JSON, nullable=False)
    vibration_feature_mean = Column(JSON, nullable=True)
    vibration_feature_std = Column(JSON, nullable=True)
    device_model = Column(String(100), default="Generic Smartphone Sensor", nullable=True)
    model_artifact_path = Column(String(500), nullable=True)
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    approval_notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    baseline = relationship("AcousticBaseline", back_populates="versions")


class AnomalyEvent(Base):
    __tablename__ = "anomaly_events"

    id = Column(Integer, primary_key=True, index=True)
    pump_id = Column(Integer, ForeignKey("pump_assets.id"), nullable=False, index=True)
    inspection_id = Column(Integer, ForeignKey("inspections.id"), unique=True, nullable=False)
    baseline_version_id = Column(Integer, ForeignKey("baseline_versions.id"), nullable=True)
    anomaly_score = Column(Float, nullable=True)  # Combined hybrid score 0.0 to 1.0
    audio_anomaly_score = Column(Float, nullable=True)
    vibration_anomaly_score = Column(Float, nullable=True)
    category = Column(String(50), nullable=False, index=True)
    modality_status = Column(String(50), default="DUAL_MODALITY", nullable=False)
    confidence_level = Column(String(30), default="HIGH", nullable=False)
    fusion_method = Column(String(60), default="weighted_sensor_fusion", nullable=False)
    baseline_sample_count = Column(Integer, default=0, nullable=False)
    model_version = Column(String(60), default="hybrid-fusion-v1", nullable=False)
    recording_quality = Column(String(30), nullable=False)
    reliability_indicator = Column(String(50), nullable=False)
    explanation = Column(Text, nullable=False)
    feature_deviations = Column(JSON, default=dict, nullable=False)
    recommended_action = Column(String(60), nullable=False)
    is_repeated_deviation = Column(Boolean, default=False, nullable=False)
    is_demo_data = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    pump = relationship("PumpAsset", back_populates="anomaly_events")
    inspection = relationship("Inspection", back_populates="anomaly_event")


class PriorityAssessment(Base):
    __tablename__ = "priority_assessments"

    id = Column(Integer, primary_key=True, index=True)
    pump_id = Column(Integer, ForeignKey("pump_assets.id"), nullable=False, index=True)
    anomaly_event_id = Column(Integer, ForeignKey("anomaly_events.id"), nullable=True)
    priority_score = Column(Float, nullable=False)  # 0 - 100
    priority_level = Column(String(40), nullable=False, index=True)
    factor_breakdown = Column(JSON, nullable=False)
    weights_used = Column(JSON, nullable=False)
    recommended_action = Column(String(120), nullable=False)
    is_demo_data = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    pump = relationship("PumpAsset", back_populates="priority_assessments")


class WorkOrder(Base):
    __tablename__ = "work_orders"

    id = Column(Integer, primary_key=True, index=True)
    work_order_code = Column(String(50), unique=True, nullable=False, index=True)
    pump_id = Column(Integer, ForeignKey("pump_assets.id"), nullable=False, index=True)
    anomaly_event_id = Column(Integer, ForeignKey("anomaly_events.id"), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_technician_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    priority = Column(String(40), default=PriorityLevel.MEDIUM.value, nullable=False)
    status = Column(String(40), default=WorkOrderStatus.OPEN.value, nullable=False, index=True)
    reason = Column(Text, nullable=False)
    instructions = Column(Text, nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    is_demo_data = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    pump = relationship("PumpAsset", back_populates="work_orders")
    maintenance_record = relationship("MaintenanceRecord", back_populates="work_order", uselist=False, cascade="all, delete-orphan")
    verification = relationship("TechnicianVerification", back_populates="work_order", uselist=False, cascade="all, delete-orphan")


class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)
    work_order_id = Column(Integer, ForeignKey("work_orders.id"), unique=True, nullable=False)
    technician_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    inspection_date = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    physical_observations = Column(Text, nullable=False)
    confirmed_cause = Column(String(255), nullable=False)  # Always entered by technician, never auto-copied from ML
    work_performed = Column(Text, nullable=False)
    parts_replaced = Column(Text, nullable=True)
    technician_comments = Column(Text, nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    work_order = relationship("WorkOrder", back_populates="maintenance_record")


class TechnicianVerification(Base):
    __tablename__ = "technician_verifications"

    id = Column(Integer, primary_key=True, index=True)
    work_order_id = Column(Integer, ForeignKey("work_orders.id"), unique=True, nullable=False)
    verified_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    pre_repair_inspection_id = Column(Integer, ForeignKey("inspections.id"), nullable=True)
    post_repair_inspection_id = Column(Integer, ForeignKey("inspections.id"), nullable=False)
    issue_resolved = Column(Boolean, nullable=False)
    feature_comparison = Column(JSON, default=dict, nullable=False)
    verification_notes = Column(Text, nullable=True)
    recalibration_recommended = Column(Boolean, default=False, nullable=False)
    verified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    work_order = relationship("WorkOrder", back_populates="verification")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)  # Null = broadcast
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(30), default="INFO", nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    link_url = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_email = Column(String(255), nullable=True)
    action = Column(String(100), nullable=False, index=True)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100), nullable=True)
    details = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)


class ApplicationSetting(Base):
    __tablename__ = "application_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(JSON, nullable=False)
    description = Column(String(255), nullable=True)
    updated_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
