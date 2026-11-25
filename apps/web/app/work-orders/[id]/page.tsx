"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Mic, Wrench } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge } from "@/components/StatusBadge";
import {
  SpectrogramViewer,
  WaveformViewer,
  VibrationWaveformViewer,
} from "@/components/WaveformAndSpectrogram";
import type { Inspection, User, WorkOrder } from "@/lib/types";

export default function WorkOrderDetailPage() {
  const params = useParams();
  const woId = Number(params.id);
  const { user } = useAuth();

  const [wo, setWo] = useState<WorkOrder | null>(null);
  const [techs, setTechs] = useState<User[]>([]);
  const [pumpInspections, setPumpInspections] = useState<Inspection[]>([]);
  const [comparison, setComparison] = useState<any>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Forms
  const [assignTechId, setAssignTechId] = useState<string>("");
  const [repairForm, setRepairForm] = useState({
    physical_observations: "",
    confirmed_cause: "",
    work_performed: "",
    parts_replaced: "",
    technician_comments: "",
  });
  const [verifyForm, setVerifyForm] = useState({
    post_repair_inspection_id: "",
    issue_resolved: true,
    verification_notes: "",
    recalibration_recommended: false,
  });

  const canAssign =
    user && ["ADMINISTRATOR", "SYSTEM_OPERATOR", "MAINTENANCE_LEAD"].includes(user.role);

  const load = async () => {
    const data = await api.get<WorkOrder>(`/work-orders/${woId}`);
    setWo(data);
    if (data.assigned_technician_id) setAssignTechId(String(data.assigned_technician_id));
    if (data.maintenance_record) {
      setRepairForm({
        physical_observations: data.maintenance_record.physical_observations,
        confirmed_cause: data.maintenance_record.confirmed_cause,
        work_performed: data.maintenance_record.work_performed,
        parts_replaced: data.maintenance_record.parts_replaced || "",
        technician_comments: data.maintenance_record.technician_comments || "",
      });
    }
    const insps = await api.get<Inspection[]>(`/inspections?pump_id=${data.pump_id}`);
    setPumpInspections(insps);
    if (data.verification) {
      const comp = await api.get<any>(`/work-orders/${woId}/comparison`).catch(() => null);
      setComparison(comp);
    }
  };

  useEffect(() => {
    if (woId) load();
    if (canAssign) {
      api.get<User[]>("/users?role=FIELD_TECHNICIAN").then(setTechs).catch(() => {});
    }
  }, [woId, canAssign]);

  if (!wo) {
    return <div className="text-sm text-[#77859a] py-12 text-center">Loading work order details…</div>;
  }

  const handleAssign = async () => {
    if (!assignTechId) return;
    await api.post(`/work-orders/${wo.id}/assign`, { technician_id: Number(assignTechId) });
    setMessage("Technician assigned.");
    load();
  };

  const handleCompleteRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/work-orders/${wo.id}/complete`, repairForm);
    setMessage("Repair findings saved. Please submit or select a post-repair audio recording to verify.");
    load();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyForm.post_repair_inspection_id) return;
    await api.post(`/work-orders/${wo.id}/verify`, {
      post_repair_inspection_id: Number(verifyForm.post_repair_inspection_id),
      issue_resolved: verifyForm.issue_resolved,
      verification_notes: verifyForm.verification_notes,
      recalibration_recommended: verifyForm.recalibration_recommended,
    });
    setMessage("Post-repair acoustic verification recorded.");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Work Order Workflow
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
              {wo.work_order_code}
            </h1>
            <StatusBadge value={wo.priority} />
            <StatusBadge value={wo.status} />
          </div>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            <Link href={`/assets/${wo.pump_id}`} className="text-[#5278ed] hover:underline font-bold">
              Pump #{wo.pump_id}
            </Link>{" "}
            · Created {new Date(wo.created_at).toLocaleString()}
          </p>
        </div>

        <Link
          href={`/record?pumpId=${wo.pump_id}&workOrderId=${wo.id}&postRepair=true`}
          className="neu-btn-primary"
        >
          <Mic className="w-4 h-4" />
          Record Post-Repair Audio
        </Link>
      </div>

      {message && (
        <div className="p-3.5 rounded-[14px] neu-inset text-xs font-semibold text-[#5278ed]">
          {message}
        </div>
      )}

      {/* Scope & Assignment Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5">
        <div className="neu-card p-6 space-y-2 text-xs">
          <h2 className="font-extrabold text-sm text-[#1d2b40]">Work Order Scope</h2>
          <p className="text-[#506078] leading-relaxed">
            <strong className="text-[#1d2b40]">Reason:</strong> {wo.reason}
          </p>
          {wo.instructions && (
            <p className="text-[#77859a] leading-relaxed pt-1">
              <strong className="text-[#506078]">Instructions:</strong> {wo.instructions}
            </p>
          )}
        </div>

        <div className="neu-card p-6 space-y-3 text-xs">
          <h2 className="font-extrabold text-sm text-[#1d2b40]">Technician Assignment</h2>
          {canAssign ? (
            <div className="flex gap-2">
              <select
                value={assignTechId}
                onChange={(e) => setAssignTechId(e.target.value)}
                className="neu-input flex-1 text-xs"
              >
                <option value="">Select technician…</option>
                {techs.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.full_name}
                  </option>
                ))}
              </select>
              <button onClick={handleAssign} className="neu-btn-primary !py-2 !px-3 !text-xs shrink-0">
                Assign
              </button>
            </div>
          ) : (
            <p className="text-[#77859a]">
              Assigned Technician ID: {wo.assigned_technician_id || "Unassigned"}
            </p>
          )}
        </div>
      </div>

      {/* Forms Grid: Physical Inspection & Post-Repair Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleCompleteRepair} className="neu-card p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#5278ed]" />
            <h2 className="text-sm font-extrabold text-[#1d2b40]">Physical Inspection & Repair Log</h2>
          </div>
          <p className="text-[11px] text-[#77859a]">
            Confirmed root cause must be physically verified by the technician on site.
          </p>
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Physical Observations</label>
            <textarea
              required
              rows={2}
              value={repairForm.physical_observations}
              onChange={(e) => setRepairForm({ ...repairForm, physical_observations: e.target.value })}
              placeholder="e.g., Loose mounting bolts, cavitation marks on impeller, worn seal"
              className="neu-input resize-y"
            />
          </div>
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">
              Confirmed Root Cause (Technician Confirmed)
            </label>
            <input
              required
              value={repairForm.confirmed_cause}
              onChange={(e) => setRepairForm({ ...repairForm, confirmed_cause: e.target.value })}
              placeholder="e.g., Bearing race wear & loose coupling flange"
              className="neu-input"
            />
          </div>
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Work Performed</label>
            <textarea
              required
              rows={2}
              value={repairForm.work_performed}
              onChange={(e) => setRepairForm({ ...repairForm, work_performed: e.target.value })}
              placeholder="e.g., Replaced shaft bearings, retorqued flange bolts, realigned casing"
              className="neu-input resize-y"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Parts Replaced</label>
              <input
                value={repairForm.parts_replaced}
                onChange={(e) => setRepairForm({ ...repairForm, parts_replaced: e.target.value })}
                placeholder="e.g., 6205-2RS bearing"
                className="neu-input"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Comments</label>
              <input
                value={repairForm.technician_comments}
                onChange={(e) => setRepairForm({ ...repairForm, technician_comments: e.target.value })}
                placeholder="Follow-up advice"
                className="neu-input"
              />
            </div>
          </div>
          <button type="submit" className="neu-btn-primary">
            Submit Repair Completion →
          </button>
        </form>

        {/* Post-Repair Verification Form */}
        <form onSubmit={handleVerify} className="neu-card p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#53bba9]" />
            <h2 className="text-sm font-extrabold text-[#1d2b40]">Post-Repair Acoustic Verification</h2>
          </div>
          <p className="text-[11px] text-[#77859a]">
            Select post-repair recording to compare acoustic evidence against pre-repair and baseline.
          </p>
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Post-Repair Inspection</label>
            <select
              required
              value={verifyForm.post_repair_inspection_id}
              onChange={(e) => setVerifyForm({ ...verifyForm, post_repair_inspection_id: e.target.value })}
              className="neu-input"
            >
              <option value="">Select post-repair recording…</option>
              {pumpInspections.map((i) => (
                <option key={i.id} value={String(i.id)}>
                  Inspection #{i.id} ({new Date(i.recorded_at).toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2.5 text-xs font-bold text-[#506078] cursor-pointer">
            <input
              type="checkbox"
              checked={verifyForm.issue_resolved}
              onChange={(e) => setVerifyForm({ ...verifyForm, issue_resolved: e.target.checked })}
              className="rounded"
            />
            Repair successfully resolved the observed acoustic issue
          </label>
          <label className="flex items-center gap-2.5 text-xs font-bold text-[#506078] cursor-pointer">
            <input
              type="checkbox"
              checked={verifyForm.recalibration_recommended}
              onChange={(e) => setVerifyForm({ ...verifyForm, recalibration_recommended: e.target.checked })}
              className="rounded"
            />
            Recommend baseline recalibration review (post-overhaul)
          </label>
          <div>
            <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Verification Notes</label>
            <textarea
              rows={2}
              value={verifyForm.verification_notes}
              onChange={(e) => setVerifyForm({ ...verifyForm, verification_notes: e.target.value })}
              placeholder="e.g., Sound levels returned to normal acoustic band. Ready for closeout."
              className="neu-input resize-y"
            />
          </div>
          <button type="submit" className="neu-btn-primary">
            Verify & Compare Before/After →
          </button>
        </form>
      </div>

      {/* Before and After Comparison */}
      {comparison && (
        <div className="neu-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
                Acoustic Verification Evidence
              </div>
              <h2 className="text-base font-extrabold text-[#1d2b40]">Before-and-After Comparison</h2>
              <p className="text-xs text-[#77859a]">
                Outcome: {comparison.issue_resolved ? "Issue Resolved" : "Follow-up Required"}
              </p>
            </div>
            <StatusBadge value={comparison.issue_resolved ? "VERIFIED" : "IN PROGRESS"} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <WaveformViewer
              title={`Before Repair (Inspection #${comparison.before?.inspection_id ?? "—"})`}
              audioUrl={comparison.before ? api.audioFileUrl(comparison.before.recording_id, "processed") : undefined}
              waveformPoints={comparison.before?.waveform_summary?.processed}
              color="#d76c70"
            />
            <WaveformViewer
              title={`After Repair (Inspection #${comparison.after?.inspection_id ?? "—"})`}
              audioUrl={comparison.after ? api.audioFileUrl(comparison.after.recording_id, "processed") : undefined}
              waveformPoints={comparison.after?.waveform_summary?.processed}
              color="#53bba9"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SpectrogramViewer
              title="Before-Repair Log-Mel Spectrogram"
              spectrogram={comparison.before?.spectrogram_summary}
            />
            <SpectrogramViewer
              title="After-Repair Log-Mel Spectrogram"
              spectrogram={comparison.after?.spectrogram_summary}
            />
          </div>

          {(comparison.before?.vibration_summary || comparison.after?.vibration_summary) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <VibrationWaveformViewer
                title={`Before Repair Vibration Traces (Inspection #${comparison.before?.inspection_id ?? "—"})`}
                data={comparison.before?.vibration_summary}
              />
              <VibrationWaveformViewer
                title={`After Repair Vibration Traces (Inspection #${comparison.after?.inspection_id ?? "—"})`}
                data={comparison.after?.vibration_summary}
              />
            </div>
          )}

          {Object.keys(comparison.feature_comparison || {}).length > 0 && (
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#506078] mb-2.5">
                Feature Differences
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                {Object.entries(comparison.feature_comparison)
                  .filter(([, val]) => typeof val === "object" && val !== null)
                  .map(([key, val]: [string, any]) => (
                    <div key={key} className="p-3 rounded-[12px] neu-inset space-y-0.5">
                      <div className="font-extrabold text-[#506078] capitalize">{key.replace(/_/g, " ")}</div>
                      <div className="text-[11px] text-[#77859a]">Before: {val.before}</div>
                      <div className="text-[11px] text-[#1d2b40] font-extrabold">After: {val.after}</div>
                      <div className="text-[11px] text-[#5278ed] font-extrabold">Δ {val.delta}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
