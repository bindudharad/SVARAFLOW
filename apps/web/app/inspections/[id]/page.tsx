"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, RefreshCw } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import {
  SpectrogramViewer,
  WaveformViewer,
  VibrationFFTViewer,
  VibrationWaveformViewer,
} from "@/components/WaveformAndSpectrogram";
import type { Inspection } from "@/lib/types";

export default function InspectionDetailPage() {
  const params = useParams();
  const inspectionId = Number(params.id);
  const { user } = useAuth();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = () => {
    api.get<Inspection>(`/inspections/${inspectionId}`).then(setInspection);
  };

  useEffect(() => {
    if (inspectionId) load();
  }, [inspectionId]);

  if (!inspection) {
    return <div className="text-sm text-[#77859a] py-12 text-center">Loading inspection details…</div>;
  }

  const rec = inspection.audio_recording;
  const qr = rec?.quality_report;
  const feats = rec?.extracted_features;
  const vib = inspection.vibration_recording;
  const vqr = vib?.quality_report;
  const vfeats = vib?.extracted_features;
  const anom = inspection.anomaly_event;
  const canApprove =
    user && ["ADMINISTRATOR", "MAINTENANCE_LEAD", "SYSTEM_OPERATOR"].includes(user.role);

  const handleApproveForBaseline = async () => {
    if (!rec) return;
    setStatusMsg(null);
    try {
      await api.post(`/assets/${inspection.pump_id}/baseline/approve`, {
        recording_ids: [rec.id],
        approval_notes: `Approved from inspection #${inspection.id}`,
      });
      setStatusMsg("Recording approved and added to pump baseline.");
      load();
    } catch (err: any) {
      setStatusMsg(err?.message || "Approval failed.");
    }
  };

  const handleReanalyze = async () => {
    if (!rec) return;
    setStatusMsg(null);
    try {
      await api.post(`/audio/analyze?recording_id=${rec.id}`);
      setStatusMsg("Re-ran anomaly screening against current baseline.");
      load();
    } catch (err: any) {
      setStatusMsg(err?.message || "Analysis failed.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Inspection Evidence
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
              Inspection #{inspection.id}
            </h1>
            <StatusBadge value={qr?.classification} />
            {inspection.is_demo_data && <DemoBadge />}
          </div>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            <Link href={`/assets/${inspection.pump_id}`} className="text-[#5278ed] hover:underline font-bold">
              Pump #{inspection.pump_id}
            </Link>{" "}
            · {new Date(inspection.recorded_at).toLocaleString()} · {inspection.operating_state}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {rec && (
            <button onClick={handleReanalyze} className="neu-btn-secondary">
              <RefreshCw className="w-3.5 h-3.5" />
              Re-Screen Baseline
            </button>
          )}
          {canApprove && rec && qr?.classification !== "REJECTED" && !rec.is_approved_for_baseline && (
            <button onClick={handleApproveForBaseline} className="neu-btn-primary">
              <Check className="w-4 h-4" />
              Approve for Baseline
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-[14px] neu-inset text-xs font-semibold text-[#5278ed]">
          {statusMsg}
        </div>
      )}

      {/* Hybrid Quality & Screening Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-4">
          {/* Audio Quality */}
          <div className="neu-card p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#1d2b40]">Acoustic Recording Quality</h2>
              <StatusBadge value={qr?.classification} />
            </div>
            {qr && (
              <>
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Duration</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">{qr.duration_seconds.toFixed(2)}s</div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">RMS Energy</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">{qr.rms_energy.toFixed(4)}</div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Est. SNR</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">
                      {qr.estimated_snr_db?.toFixed(1) ?? "—"} dB
                    </div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Peak Amplitude</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">{qr.peak_amplitude.toFixed(3)}</div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Clipping</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">
                      {(qr.clipping_ratio * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Silence</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">
                      {(qr.silence_ratio * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
                <ul className="text-xs text-[#627188] list-disc pl-4 space-y-1 mt-2">
                  {qr.messages.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Accelerometer Vibration Quality */}
          {vib && (
            <div className="neu-card p-6 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1d2b40]">Casing Accelerometer Quality</h2>
                  <div className="text-[11px] text-[#77859a]">{vib.device_model || "Smartphone Casing Sensor"}</div>
                </div>
                <StatusBadge value={vqr?.classification || "ACCEPTABLE"} />
              </div>
              {vqr && (
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Sampling Rate</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">{vqr.effective_sample_rate_hz} Hz</div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Samples</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">{vqr.sample_count}</div>
                  </div>
                  <div className="p-3 rounded-[12px] neu-inset">
                    <div className="text-[10px] text-[#77859a]">Sampling Jitter</div>
                    <div className="font-extrabold text-[#1d2b40] text-sm mt-0.5">{vqr.sampling_jitter_ms.toFixed(1)} ms</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Anomaly Screening & Sensor Fusion Result */}
        <div className="neu-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-[#1d2b40]">Hybrid Anomaly Screening</h2>
              <div className="text-[11px] text-[#77859a]">Sensor Fusion: Audio + Accelerometer</div>
            </div>
            <StatusBadge value={anom?.category} />
          </div>
          {anom && (
            <>
              <div className="flex items-baseline gap-4">
                <div className="font-display text-4xl font-extrabold text-[#1d2b40]">
                  {anom.anomaly_score !== null && anom.anomaly_score !== undefined
                    ? `${(anom.anomaly_score * 100).toFixed(1)}`
                    : "N/A"}{" "}
                  <span className="text-sm font-bold text-[#9aa5b4]">/ 100</span>
                </div>
                <div className="text-xs space-y-0.5">
                  <div className="font-extrabold text-[#5278ed]">
                    {anom.modality_status || "DUAL_MODALITY"} · Confidence: {anom.confidence_level || "HIGH"}
                  </div>
                  <div className="text-[11px] text-[#77859a]">
                    Model: {anom.model_version} · Baseline samples: {anom.baseline_sample_count}
                  </div>
                </div>
              </div>

              {/* Modality breakdown bars */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-[12px] neu-inset">
                  <div className="text-[10px] text-[#77859a] font-bold">Acoustic Deviation Score</div>
                  <div className="font-extrabold text-[#1d2b40] text-base mt-0.5">
                    {anom.audio_anomaly_score !== null && anom.audio_anomaly_score !== undefined
                      ? `${(anom.audio_anomaly_score * 100).toFixed(1)} / 100`
                      : "N/A"}
                  </div>
                </div>
                <div className="p-3 rounded-[12px] neu-inset">
                  <div className="text-[10px] text-[#77859a] font-bold">Vibration Deviation Score</div>
                  <div className="font-extrabold text-[#1d2b40] text-base mt-0.5">
                    {anom.vibration_anomaly_score !== null && anom.vibration_anomaly_score !== undefined
                      ? `${(anom.vibration_anomaly_score * 100).toFixed(1)} / 100`
                      : "N/A (Audio only)"}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#506078] leading-relaxed">{anom.explanation}</p>
              
              <div className="p-3.5 rounded-[14px] neu-inset text-xs space-y-1">
                <div>
                  <span className="font-extrabold text-[#1d2b40]">Recommended Action: </span>
                  <span className="text-[#5278ed] font-extrabold">{anom.recommended_action}</span>
                </div>
                <p className="text-[11px] text-[#77859a] leading-tight pt-1">
                  <strong>DISCLAIMER:</strong> SVARAFLOW is an anomaly screening and maintenance prioritization tool.
                  Acoustic and vibration screening results indicate behavioral deviations against the approved baseline
                  and do NOT constitute an automated mechanical diagnosis. Physical inspection by a certified technician is required.
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Waveforms & Spectrogram */}
      {rec && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <WaveformViewer
              title="Original Capture Waveform"
              audioUrl={api.audioFileUrl(rec.id, "original")}
              waveformPoints={rec.waveform_summary?.original}
              color="#68788f"
            />
            <WaveformViewer
              title="Standardized & Filtered Waveform (22.05 kHz Mono)"
              audioUrl={api.audioFileUrl(rec.id, "processed")}
              waveformPoints={rec.waveform_summary?.processed}
              color="#5278ed"
            />
          </div>
          <SpectrogramViewer spectrogram={rec.spectrogram_summary} />
        </div>
      )}

      {/* Vibration Traces & FFT Spectrum */}
      {vib && (
        <div className="space-y-5">
          <VibrationWaveformViewer
            data={vib.raw_data_summary}
            title="3-Axis Accelerometer Vibration Traces (X / Y / Z & Magnitude m/s²)"
          />
          <VibrationFFTViewer
            data={vib.fft_spectrum_summary}
            dominantFreq={vfeats?.summary_stats?.dominant_frequency_hz}
            title="Vibration FFT Harmonic Spectrum (Casing Rumble & Bearing Impacts)"
          />
        </div>
      )}

      {/* Extracted Features */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {feats && (
          <div className="neu-card p-6">
            <h2 className="text-sm font-extrabold text-[#1d2b40] mb-3">
              Acoustic Features ({feats.extractor_version})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Spectral Centroid</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{feats.summary_stats.spectral_centroid_hz} Hz</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Bandwidth</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{feats.summary_stats.spectral_bandwidth_hz} Hz</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Roll-off</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{feats.summary_stats.spectral_rolloff_hz} Hz</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Zero-Crossing Rate</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{feats.summary_stats.zero_crossing_rate}</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">RMS Energy</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{feats.summary_stats.rms_energy}</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Spectral Flatness</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{feats.summary_stats.spectral_flatness}</div>
              </div>
            </div>
          </div>
        )}

        {vfeats && (
          <div className="neu-card p-6">
            <h2 className="text-sm font-extrabold text-[#1d2b40] mb-3">
              Vibration Features ({vfeats.extractor_version})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">RMS Magnitude</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{vfeats.summary_stats.rms_magnitude_mps2} m/s²</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Peak Acceleration</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{vfeats.summary_stats.peak_accel_mps2} m/s²</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Crest Factor</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{vfeats.summary_stats.crest_factor}</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Kurtosis</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{vfeats.summary_stats.kurtosis}</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Dominant Peak</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{vfeats.summary_stats.dominant_frequency_hz} Hz</div>
              </div>
              <div className="p-3 rounded-[12px] neu-inset">
                <div className="text-[10px] text-[#77859a]">Spectral Centroid</div>
                <div className="font-extrabold text-[#1d2b40] mt-0.5">{vfeats.summary_stats.spectral_centroid_hz} Hz</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
