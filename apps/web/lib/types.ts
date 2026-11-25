export type UserRole =
  | "FIELD_TECHNICIAN"
  | "SYSTEM_OPERATOR"
  | "MAINTENANCE_LEAD"
  | "ADMINISTRATOR";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PumpAsset {
  id: number;
  pump_code: string;
  name: string;
  location: string;
  gps_lat?: number | null;
  gps_lng?: number | null;
  pump_type: string;
  installation_date?: string | null;
  operating_state: string;
  description?: string | null;
  households_dependent: number;
  has_backup_storage: boolean;
  storage_buffer_hours: number;
  last_maintenance_date?: string | null;
  assigned_technician_id?: number | null;
  status: string;
  is_demo_data: boolean;
  created_at: string;
  updated_at: string;
}

export interface QualityReport {
  id: number;
  classification: "ACCEPTABLE" | "WARNING" | "REJECTED";
  duration_seconds: number;
  rms_energy: number;
  peak_amplitude: number;
  clipping_ratio: number;
  silence_ratio: number;
  estimated_snr_db?: number | null;
  noise_floor_rms?: number | null;
  messages: string[];
}

export interface ExtractedFeature {
  id: number;
  feature_vector: number[];
  feature_names: string[];
  summary_stats: Record<string, any>;
  segment_count: number;
  extractor_version: string;
}

export interface VibrationQualityReport {
  id: number;
  classification: "ACCEPTABLE" | "WARNING" | "REJECTED" | "INSUFFICIENT_DATA";
  duration_seconds: number;
  sample_count: number;
  effective_sample_rate_hz: number;
  sampling_jitter_ms: number;
  clipping_ratio: number;
  zero_motion_detected: boolean;
  messages: string[];
}

export interface ExtractedVibrationFeature {
  id: number;
  feature_vector: number[];
  feature_names: string[];
  summary_stats: Record<string, any>;
  extractor_version: string;
}

export interface VibrationRecording {
  id: number;
  inspection_id: number;
  device_model?: string | null;
  sampling_rate_hz?: number | null;
  duration_seconds?: number | null;
  sample_count?: number | null;
  raw_data_summary?: {
    timestamps: number[];
    x: number[];
    y: number[];
    z: number[];
    magnitude: number[];
  } | null;
  fft_spectrum_summary?: {
    frequencies: number[];
    magnitude: number[];
  } | null;
  is_approved_for_baseline: boolean;
  is_synthetic_demo: boolean;
  quality_report?: VibrationQualityReport | null;
  extracted_features?: ExtractedVibrationFeature | null;
  created_at: string;
}

export interface AudioRecording {
  id: number;
  inspection_id: number;
  original_filename: string;
  mime_type?: string | null;
  file_size_bytes: number;
  duration_seconds?: number | null;
  sample_rate?: number | null;
  channels: number;
  is_approved_for_baseline: boolean;
  is_synthetic_demo: boolean;
  waveform_summary?: {
    original: number[];
    processed: number[];
    duration_seconds: number;
  } | null;
  spectrogram_summary?: {
    bands: number[][];
    n_mels: number;
    time_frames: number;
    min_db: number;
    max_db: number;
  } | null;
  quality_report?: QualityReport | null;
  extracted_features?: ExtractedFeature | null;
  created_at: string;
}

export interface AnomalyEvent {
  id: number;
  pump_id: number;
  inspection_id: number;
  baseline_version_id?: number | null;
  anomaly_score?: number | null;
  audio_anomaly_score?: number | null;
  vibration_anomaly_score?: number | null;
  category: string;
  modality_status?: string | null;
  confidence_level?: string | null;
  fusion_method?: string | null;
  baseline_sample_count: number;
  model_version: string;
  recording_quality: string;
  reliability_indicator: string;
  explanation: string;
  feature_deviations: Record<string, { z_score: number; observed: number; baseline_mean: number }>;
  recommended_action: string;
  is_repeated_deviation: boolean;
  is_demo_data: boolean;
  created_at: string;
}

export interface Inspection {
  id: number;
  idempotency_key?: string | null;
  pump_id: number;
  technician_id: number;
  recorded_at: string;
  operating_state: string;
  recording_distance_m: number;
  recording_orientation: string;
  device_info?: string | null;
  notes?: string | null;
  is_post_repair: boolean;
  work_order_id?: number | null;
  is_demo_data: boolean;
  audio_recording?: AudioRecording | null;
  vibration_recording?: VibrationRecording | null;
  anomaly_event?: AnomalyEvent | null;
  created_at: string;
}

export interface BaselineVersion {
  id: number;
  version_number: number;
  sample_recording_ids: number[];
  device_model?: string | null;
  approval_notes?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AcousticBaseline {
  id: number;
  pump_id: number;
  status: string;
  active_version_id?: number | null;
  approved_sample_count: number;
  min_samples_required: number;
  versions: BaselineVersion[];
  updated_at: string;
}

export interface PriorityQueueItem {
  pump_id: number;
  pump_code: string;
  pump_name: string;
  location: string;
  asset_status: string;
  households_dependent: number;
  has_backup_storage: boolean;
  storage_buffer_hours: number;
  is_demo_data: boolean;
  last_inspection_at?: string | null;
  anomaly_score?: number | null;
  anomaly_category: string;
  priority_assessment_id?: number | null;
  priority_score: number;
  priority_level: string;
  factor_breakdown: Record<string, { raw_score: number; weighted_contribution: number; note: string }>;
  recommended_action: string;
}

export interface WorkOrder {
  id: number;
  work_order_code: string;
  pump_id: number;
  anomaly_event_id?: number | null;
  created_by_id: number;
  assigned_technician_id?: number | null;
  priority: string;
  status: string;
  reason: string;
  instructions?: string | null;
  due_date?: string | null;
  is_demo_data: boolean;
  maintenance_record?: {
    id: number;
    inspection_date: string;
    physical_observations: string;
    confirmed_cause: string;
    work_performed: string;
    parts_replaced?: string | null;
    technician_comments?: string | null;
    completed_at?: string | null;
  } | null;
  verification?: {
    id: number;
    pre_repair_inspection_id?: number | null;
    post_repair_inspection_id: number;
    issue_resolved: boolean;
    feature_comparison: Record<string, any>;
    verification_notes?: string | null;
    recalibration_recommended: boolean;
    verified_at: string;
  } | null;
  created_at: string;
  updated_at: string;
}
