"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Mic, RefreshCw } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import type { AcousticBaseline, AnomalyEvent, Inspection, PumpAsset, WorkOrder } from "@/lib/types";

const TABS = [
  "Overview",
  "Recordings",
  "Acoustic Baseline",
  "Anomaly History",
  "Work Orders",
  "Maintenance History",
] as const;

export default function AssetDetailPage() {
  const params = useParams();
  const assetId = Number(params.id);
  const { user } = useAuth();

  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [asset, setAsset] = useState<PumpAsset | null>(null);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [baseline, setBaseline] = useState<AcousticBaseline | null>(null);
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [selectedRecIds, setSelectedRecIds] = useState<number[]>([]);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const canManageBaseline =
    user && ["ADMINISTRATOR", "MAINTENANCE_LEAD", "SYSTEM_OPERATOR"].includes(user.role);

  const loadAll = async () => {
    const [a, insps, base, anoms, wos] = await Promise.all([
      api.get<PumpAsset>(`/assets/${assetId}`),
      api.get<Inspection[]>(`/inspections?pump_id=${assetId}`),
      api.get<AcousticBaseline>(`/assets/${assetId}/baseline`),
      api.get<AnomalyEvent[]>(`/assets/${assetId}/anomalies`),
      api.get<WorkOrder[]>(`/work-orders?pump_id=${assetId}`),
    ]);
    setAsset(a);
    setInspections(insps);
    setBaseline(base);
    setAnomalies(anoms);
    setWorkOrders(wos);
  };

  useEffect(() => {
    if (assetId) loadAll();
  }, [assetId]);

  if (!asset) {
    return <div className="text-sm text-[#77859a] py-12 text-center">Loading pump asset details…</div>;
  }

  const handleApproveBaseline = async () => {
    if (selectedRecIds.length === 0) return;
    setMessage(null);
    try {
      const updated = await api.post<AcousticBaseline>(`/assets/${assetId}/baseline/approve`, {
        recording_ids: selectedRecIds,
        approval_notes: approvalNotes || "Approved via asset baseline console",
      });
      setBaseline(updated);
      setSelectedRecIds([]);
      setApprovalNotes("");
      setMessage(`Baseline updated (${updated.approved_sample_count}/${updated.min_samples_required} approved samples).`);
      loadAll();
    } catch (err: any) {
      setMessage(err?.message || "Failed to approve baseline samples");
    }
  };

  const handleRequestRecalibration = async () => {
    const updated = await api.post<AcousticBaseline>(`/assets/${assetId}/baseline`);
    setBaseline(updated);
    setMessage("Baseline marked as NEEDS RECALIBRATION.");
  };

  const chartData = anomalies
    .filter((a) => a.anomaly_score !== null)
    .map((a) => ({
      date: new Date(a.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: Number(((a.anomaly_score || 0) * 100).toFixed(1)),
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Asset Profile
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
              {asset.pump_code} — {asset.name}
            </h1>
            <StatusBadge value={asset.status} />
            {asset.is_demo_data && <DemoBadge />}
          </div>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            {asset.location} · {asset.pump_type}
          </p>
        </div>
        <Link href={`/record?pumpId=${asset.id}`} className="neu-btn-primary">
          <Mic className="w-4 h-4" />
          Record Audio for {asset.pump_code}
        </Link>
      </div>

      {/* Tabs */}
      <div className="neu-card p-1.5 flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-xs font-extrabold rounded-[12px] whitespace-nowrap transition-all ${
              tab === t
                ? "neu-inset text-[#5278ed]"
                : "text-[#68788e] hover:text-[#1d2b40]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {message && (
        <div className="p-3.5 rounded-[14px] neu-inset text-xs font-semibold text-[#5278ed]">
          {message}
        </div>
      )}

      {/* Tab Content */}
      {tab === "Overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="neu-card p-6 space-y-4 text-xs">
            <h2 className="text-sm font-extrabold text-[#1d2b40]">Asset Metadata</h2>
            <div className="grid grid-cols-2 gap-y-2.5 text-[#627188]">
              <span>Operating State:</span>
              <span className="font-extrabold text-[#1d2b40]">{asset.operating_state}</span>
              <span>Dependent Households:</span>
              <span className="font-extrabold text-[#1d2b40]">{asset.households_dependent}</span>
              <span>Backup Storage:</span>
              <span className="font-extrabold text-[#1d2b40]">
                {asset.has_backup_storage ? `Yes (${asset.storage_buffer_hours}h buffer)` : "None"}
              </span>
              <span>Installation Date:</span>
              <span className="font-extrabold text-[#1d2b40]">{asset.installation_date || "Not recorded"}</span>
              <span>Last Maintenance:</span>
              <span className="font-extrabold text-[#1d2b40]">
                {asset.last_maintenance_date
                  ? new Date(asset.last_maintenance_date).toLocaleDateString()
                  : "Never recorded"}
              </span>
            </div>
            {asset.description && (
              <p className="pt-3 border-t border-[#d9e0e9] text-[#77859a] leading-relaxed">
                {asset.description}
              </p>
            )}
          </div>

          <div className="neu-card p-6 space-y-4 text-xs">
            <h2 className="text-sm font-extrabold text-[#1d2b40]">Acoustic Baseline Summary</h2>
            <div className="flex items-center gap-2">
              <span className="text-[#627188]">Status:</span>
              <StatusBadge value={baseline?.status} />
            </div>
            <p className="text-[#627188]">
              Approved Samples:{" "}
              <strong className="text-[#1d2b40] font-extrabold">
                {baseline?.approved_sample_count ?? 0} / {baseline?.min_samples_required ?? 5}
              </strong>{" "}
              (provisional minimum)
            </p>
            <div className="p-3.5 rounded-[12px] neu-inset text-[#77859a] leading-relaxed">
              SVARAFLOW compares recordings exclusively against this pump&apos;s own approved acoustic baseline, never a
              universal template.
            </div>
          </div>
        </div>
      )}

      {tab === "Recordings" && (
        <div className="neu-card p-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[650px]">
              <thead>
                <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Quality</th>
                  <th className="py-3 px-3">Duration</th>
                  <th className="py-3 px-3">Baseline</th>
                  <th className="py-3 px-3">Anomaly Score</th>
                  <th className="py-3 px-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
                {inspections.map((insp) => (
                  <tr key={insp.id} className="hover:bg-white/25 transition-colors">
                    <td className="py-3.5 px-3 font-semibold text-[#1d2b40]">
                      {new Date(insp.recorded_at).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge value={insp.audio_recording?.quality_report?.classification} />
                    </td>
                    <td className="py-3.5 px-3">
                      {insp.audio_recording?.duration_seconds?.toFixed(1) ?? "—"}s
                    </td>
                    <td className="py-3.5 px-3">
                      {insp.audio_recording?.is_approved_for_baseline ? (
                        <span className="text-[#4a9e90] font-extrabold">Approved Sample</span>
                      ) : (
                        <span className="text-[#9aa5b4]">Not in baseline</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge value={insp.anomaly_event?.category} />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <Link
                        href={`/inspections/${insp.id}`}
                        className="text-xs font-extrabold text-[#5278ed] hover:underline"
                      >
                        Inspect Audio →
                      </Link>
                    </td>
                  </tr>
                ))}
                {inspections.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#9aa5b4]">
                      No recordings captured for this pump yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "Acoustic Baseline" && (
        <div className="space-y-5">
          <div className="neu-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-extrabold text-[#1d2b40]">Baseline Calibration</h2>
                <StatusBadge value={baseline?.status} />
              </div>
              <p className="text-xs text-[#77859a] mt-1">
                Select technician-verified normal recordings below to train or update this pump&apos;s Isolation Forest
                baseline.
              </p>
            </div>
            {canManageBaseline && (
              <button onClick={handleRequestRecalibration} className="neu-btn-secondary">
                <RefreshCw className="w-3.5 h-3.5" />
                Mark Needs Recalibration
              </button>
            )}
          </div>

          {canManageBaseline && (
            <div className="neu-card p-6 space-y-4">
              <h3 className="text-sm font-extrabold text-[#1d2b40]">Approve Recordings as Normal Baseline</h3>
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {inspections
                  .filter((i) => i.audio_recording && i.audio_recording.quality_report?.classification !== "REJECTED")
                  .map((i) => {
                    const recId = i.audio_recording!.id;
                    const checked = selectedRecIds.includes(recId);
                    return (
                      <label
                        key={i.id}
                        className="flex items-center justify-between p-3 rounded-[14px] neu-inset cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedRecIds((prev) =>
                                e.target.checked ? [...prev, recId] : prev.filter((id) => id !== recId)
                              )
                            }
                            className="rounded"
                          />
                          <div>
                            <div className="font-extrabold text-[#1d2b40]">
                              Recording #{recId} · {new Date(i.recorded_at).toLocaleString()}
                            </div>
                            <div className="text-[11px] text-[#77859a]">
                              {i.operating_state} · {i.audio_recording?.duration_seconds?.toFixed(1)}s
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={i.audio_recording?.quality_report?.classification} />
                          {i.audio_recording?.is_approved_for_baseline && (
                            <span className="text-[11px] text-[#4a9e90] font-extrabold">Already Approved</span>
                          )}
                        </div>
                      </label>
                    );
                  })}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder="Approval notes (e.g., Verified normal operation post-inspection)"
                  className="neu-input flex-1"
                />
                <button
                  onClick={handleApproveBaseline}
                  disabled={selectedRecIds.length === 0}
                  className="neu-btn-primary"
                >
                  <Check className="w-4 h-4" />
                  Approve Selected ({selectedRecIds.length})
                </button>
              </div>
            </div>
          )}

          {/* Baseline Versions */}
          <div className="neu-card p-6">
            <h3 className="text-sm font-extrabold text-[#1d2b40] mb-3">Historical Baseline Versions</h3>
            {baseline?.versions.length ? (
              <div className="space-y-2.5 text-xs">
                {baseline.versions.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-[14px] neu-inset flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="font-extrabold text-[#1d2b40]">Version {v.version_number}</span>
                      <span className="ml-2 text-[#77859a]">
                        {v.sample_recording_ids.length} samples · {new Date(v.created_at).toLocaleDateString()}
                        {v.device_model && ` · Sensor: ${v.device_model}`}
                      </span>
                      {v.approval_notes && (
                        <div className="text-[#627188] mt-1">{v.approval_notes}</div>
                      )}
                    </div>
                    {v.is_active && <StatusBadge value="ACTIVE" />}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#9aa5b4]">No active baseline version trained yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === "Anomaly History" && (
        <div className="neu-card p-6">
          <h2 className="text-sm font-extrabold text-[#1d2b40] mb-3">Anomaly Score Trajectory (0–100)</h2>
          <div className="h-64">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="4 6" stroke="#d5dce7" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#99a4b3" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#99a4b3" }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#d76c70" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#9aa5b4]">
                No scored anomaly events yet for this pump.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "Work Orders" && (
        <div className="neu-card p-6 overflow-hidden">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                <th className="py-3 px-3">Work Order</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Reason</th>
                <th className="py-3 px-3 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
              {workOrders.map((wo) => (
                <tr key={wo.id} className="hover:bg-white/25 transition-colors">
                  <td className="py-3.5 px-3 font-extrabold text-[#1d2b40]">{wo.work_order_code}</td>
                  <td className="py-3.5 px-3"><StatusBadge value={wo.priority} /></td>
                  <td className="py-3.5 px-3"><StatusBadge value={wo.status} /></td>
                  <td className="py-3.5 px-3 text-[#627188]">{wo.reason}</td>
                  <td className="py-3.5 px-3 text-right">
                    <Link href={`/work-orders/${wo.id}`} className="text-xs font-extrabold text-[#5278ed] hover:underline">
                      Manage →
                    </Link>
                  </td>
                </tr>
              ))}
              {workOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#9aa5b4]">
                    No work orders for this pump.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "Maintenance History" && (
        <div className="space-y-4">
          {workOrders
            .filter((wo) => wo.maintenance_record)
            .map((wo) => (
              <div key={wo.id} className="neu-card p-6 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-[#1d2b40]">{wo.work_order_code}</span>
                  <StatusBadge value={wo.status} />
                </div>
                <div>
                  <span className="text-[#77859a]">Confirmed Cause (Technician): </span>
                  <strong className="text-[#1d2b40] font-extrabold">{wo.maintenance_record!.confirmed_cause}</strong>
                </div>
                <div className="text-[#627188] leading-relaxed">{wo.maintenance_record!.work_performed}</div>
                {wo.verification && (
                  <div className="pt-2.5 border-t border-[#d9e0e9] text-[11px] text-[#4a9e90] font-extrabold">
                    Post-Repair Verification: {wo.verification.issue_resolved ? "Issue Resolved" : "Requires Follow-up"}
                  </div>
                )}
              </div>
            ))}
          {workOrders.filter((wo) => wo.maintenance_record).length === 0 && (
            <div className="neu-card p-10 text-center text-xs text-[#9aa5b4]">
              No completed maintenance records recorded for this pump yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
