"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarCheck2, Check, ListChecks, Mic, Search, Warehouse, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { AcousticOrb3D } from "@/components/AcousticOrb3D";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import { enqueueOfflineRecording, uploadQueuedItem } from "@/lib/offlineQueue";
import type { Inspection, PriorityQueueItem, PumpAsset, WorkOrder } from "@/lib/types";

export default function OverviewPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [summary, setSummary] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [queue, setQueue] = useState<PriorityQueueItem[]>([]);
  const [pumps, setPumps] = useState<PumpAsset[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  // Filters
  const [trendPumpId, setTrendPumpId] = useState<string>("");
  const [trendLimit, setTrendLimit] = useState<number>(14);
  const [inspectionSearch, setInspectionSearch] = useState("");

  // Modals
  const [inspModalOpen, setInspModalOpen] = useState(false);
  const [woModalOpen, setWoModalOpen] = useState(false);

  // Quick Inspection Modal State
  const [quickPumpId, setQuickPumpId] = useState<number>(0);
  const [quickState, setQuickState] = useState("RUNNING_NORMAL");
  const [quickDist, setQuickDist] = useState(1.0);
  const [quickOrient, setQuickOrient] = useState("Front casing");
  const [quickFile, setQuickFile] = useState<File | null>(null);
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickMsg, setQuickMsg] = useState<string | null>(null);

  // Quick Work Order Modal State
  const [woForm, setWoForm] = useState({
    pump_id: 0,
    priority: "HIGH PRIORITY",
    reason: "",
    instructions: "",
  });
  const [woSubmitting, setWoSubmitting] = useState(false);

  const canCreateWO =
    user && ["ADMINISTRATOR", "SYSTEM_OPERATOR", "MAINTENANCE_LEAD"].includes(user.role);

  const loadDashboard = async () => {
    setBackendError(null);
    try {
      const [s, a, q, ps, wos, insps] = await Promise.all([
        api.get<any>("/dashboard/summary"),
        api.get<any>(`/dashboard/analytics${trendPumpId ? `?pump_id=${trendPumpId}` : ""}`),
        api.get<PriorityQueueItem[]>("/priority-queue"),
        api.get<PumpAsset[]>("/assets"),
        api.get<WorkOrder[]>("/work-orders"),
        api.get<Inspection[]>("/inspections?limit=25"),
      ]);
      setSummary(s);
      setAnalytics(a);
      setQueue(q);
      setPumps(ps);
      setWorkOrders(wos);
      setInspections(insps);
      if (ps.length > 0) {
        if (!quickPumpId) setQuickPumpId(ps[0].id);
        if (!woForm.pump_id) setWoForm((f) => ({ ...f, pump_id: ps[0].id }));
      }
    } catch (err: any) {
      setBackendError(err?.message || "Unable to reach SVARAFLOW backend API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [trendPumpId]);

  const trendData = (analytics?.anomaly_trend || [])
    .filter((d: any) => d.anomaly_score !== null)
    .slice(-trendLimit)
    .map((d: any) => ({
      date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: Number((d.anomaly_score * 100).toFixed(1)),
      pump: d.pump_code,
    }));

  const latestScore = trendData.length > 0 ? trendData[trendData.length - 1].score : null;

  const filteredInspections = inspections.filter((i) => {
    if (!inspectionSearch.trim()) return true;
    const term = inspectionSearch.toLowerCase();
    const pumpCode = pumps.find((p) => p.id === i.pump_id)?.pump_code.toLowerCase() || "";
    const cat = i.anomaly_event?.category.toLowerCase() || "";
    const qual = i.audio_recording?.quality_report?.classification.toLowerCase() || "";
    return pumpCode.includes(term) || cat.includes(term) || qual.includes(term) || String(i.id).includes(term);
  });

  const handleExportQueueCsv = () => {
    const rows = [
      ["Pump ID", "Name", "Location", "Priority Level", "Priority Score", "Households", "Backup", "Recommended Action"],
      ...queue.map((item) => [
        item.pump_code,
        item.pump_name,
        item.location,
        item.priority_level,
        item.priority_score.toFixed(1),
        String(item.households_dependent),
        item.has_backup_storage ? `${item.storage_buffer_hours}h` : "None",
        item.recommended_action,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "svaraflow-priority-queue.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickInspectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickFile || !quickPumpId) return;
    setQuickSubmitting(true);
    setQuickMsg(null);
    const selectedPump = pumps.find((p) => p.id === quickPumpId);
    try {
      const queued = await enqueueOfflineRecording({
        pump_id: quickPumpId,
        pump_label: selectedPump ? `${selectedPump.pump_code} — ${selectedPump.name}` : `Pump #${quickPumpId}`,
        operating_state: quickState,
        recording_distance_m: quickDist,
        recording_orientation: quickOrient,
        device_info: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 180) : "Browser",
        notes: "Submitted from dashboard quick inspection",
        is_post_repair: false,
        filename: quickFile.name,
        mime_type: quickFile.type || "audio/wav",
        blob: quickFile,
      });
      const created = await uploadQueuedItem(queued);
      setInspModalOpen(false);
      setQuickFile(null);
      await loadDashboard();
      router.push(`/inspections/${created.id}`);
    } catch (err: any) {
      setQuickMsg(err?.message || "Upload failed. Saved to offline queue.");
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setWoSubmitting(true);
    try {
      const wo = await api.post<WorkOrder>("/work-orders", woForm);
      setWoModalOpen(false);
      setWoForm((f) => ({ ...f, reason: "", instructions: "" }));
      await loadDashboard();
      router.push(`/work-orders/${wo.id}`);
    } finally {
      setWoSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Data-state Banner (Real vs Demo vs Error) */}
      {backendError ? (
        <div className="flex items-center gap-3 px-4 py-3 rounded-[14px] neu-inset text-xs text-[#be6769] font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Backend connection error: {backendError}. Verify FastAPI is running on port 8000.</span>
        </div>
      ) : summary?.contains_demo_data ? (
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-2.5 rounded-[14px] neu-inset text-[11px] text-[#78869b]">
          <span className="w-2 h-2 rounded-full bg-[#53bba9] shadow-[0_0_0_4px_rgba(83,187,169,0.15)]" />
          <strong className="text-[#51627a]">MIXED / DEMO DATA PRESENT</strong>
          <span>Includes seeded illustrative pumps (P-014, P-022, P-031) badged as SIMULATED DEMO alongside live records.</span>
          <span className="ml-auto text-[#97a2b1] hidden sm:inline">FOXGLITCH / PRASUNEX INNOVATHON 2026</span>
        </div>
      ) : null}

      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 items-center gap-7 min-h-[340px]">
        <div>
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full neu-inset text-[10px] tracking-[1.4px] uppercase font-extrabold text-[#78879a]">
            <span className="w-2 h-2 rounded-full bg-[#53bba9] shadow-[0_0_0_4px_rgba(83,187,169,0.14)]" />
            Community water infrastructure
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] font-extrabold tracking-[-2.6px] leading-[1.04] mt-5 mb-4 text-[#1d2b40]">
            Hear the change.
            <br />
            <span className="text-[#5278ed]">Prioritize the response.</span>
          </h1>
          <p className="text-[14px] leading-[1.8] text-[#77859a] max-w-[520px] mb-6">
            Phone-based acoustic screening that helps field teams compare each pump with its own baseline, surface
            unusual behaviour, and organize maintenance around community impact.
          </p>
          <div className="flex flex-wrap items-center gap-3.5">
            <button onClick={() => setInspModalOpen(true)} className="neu-btn-primary">
              ＋ Quick upload <span>↗</span>
            </button>
            <Link href="/record" className="neu-btn-secondary">
              <Mic className="w-4 h-4 text-[#5278ed]" />
              Record with mic
            </Link>
            <Link href="/priority" className="neu-btn-secondary">
              View priority queue →
            </Link>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#98a3b3] mt-5">
            <Check className="w-3.5 h-3.5 text-[#53bba9]" />
            <span>Anomaly screening is an inspection signal—not an automatic fault diagnosis.</span>
          </div>
        </div>

        <div className="flex justify-center">
          <AcousticOrb3D />
        </div>
      </section>

      {/* At a glance — 4 Neumorphic Metric Cards */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
              Network snapshot
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#1d2b40]">At a glance</h2>
          </div>
          <div className="text-[11px] text-[#929eaf]">Live metrics from PostgreSQL / FastAPI</div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="neu-card neu-card-hover p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#506078]">Registered pumps</div>
                <div className="text-[10px] text-[#9aa5b4] mt-0.5">Active fleet registry</div>
              </div>
              <div className="w-9 h-9 rounded-[13px] neu-inset grid place-items-center text-[#5278ed]">
                <Warehouse className="w-4 h-4" />
              </div>
            </div>
            <div className="font-display text-3xl font-extrabold tracking-tight mt-4 mb-1">
              {loading ? "—" : String(summary?.total_pumps ?? 0).padStart(2, "0")}
            </div>
            <div className="text-[10px] text-[#92a0b1]">
              <b className="text-[#53bba9]">{summary?.stable_pumps ?? 0} stable</b> · {summary?.monitoring_pumps ?? 0} monitoring
            </div>
            <div className="h-7 flex items-end gap-1 mt-3">
              {[34, 46, 42, 58, 65, 76, 92].map((h, i) => (
                <i
                  key={i}
                  className="flex-1 rounded-t-[5px] opacity-80"
                  style={{ height: `${h}%`, background: "linear-gradient(180deg,#91aaff,#5f7ee9)" }}
                />
              ))}
            </div>
          </div>

          <div className="neu-card neu-card-hover p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#506078]">Needs review</div>
                <div className="text-[10px] text-[#9aa5b4] mt-0.5">Requires operator attention</div>
              </div>
              <div className="w-9 h-9 rounded-[13px] neu-inset grid place-items-center text-[#d99a4b]">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="font-display text-3xl font-extrabold tracking-tight mt-4 mb-1">
              {loading ? "—" : String(summary?.pumps_requiring_inspection ?? 0).padStart(2, "0")}
            </div>
            <div className="text-[10px] text-[#92a0b1]">
              <b className="text-[#d99a4b]">Inspection</b> recommended
            </div>
            <div className="h-7 flex items-end gap-1 mt-3">
              {[22, 38, 31, 52, 43, 68, 55].map((h, i) => (
                <i
                  key={i}
                  className="flex-1 rounded-t-[5px] opacity-80"
                  style={{ height: `${h}%`, background: "linear-gradient(180deg,#efc58d,#d89a4d)" }}
                />
              ))}
            </div>
          </div>

          <div className="neu-card neu-card-hover p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#506078]">Open work orders</div>
                <div className="text-[10px] text-[#9aa5b4] mt-0.5">Maintenance in progress</div>
              </div>
              <div className="w-9 h-9 rounded-[13px] neu-inset grid place-items-center text-[#8b7be8]">
                <ListChecks className="w-4 h-4" />
              </div>
            </div>
            <div className="font-display text-3xl font-extrabold tracking-tight mt-4 mb-1">
              {loading ? "—" : String(summary?.active_work_orders ?? 0).padStart(2, "0")}
            </div>
            <div className="text-[10px] text-[#92a0b1]">
              <b className="text-[#53bba9]">{summary?.completed_maintenance_cases ?? 0} completed</b> cases
            </div>
            <div className="h-7 flex items-end gap-1 mt-3">
              {[67, 52, 75, 45, 62, 40, 31].map((h, i) => (
                <i
                  key={i}
                  className="flex-1 rounded-t-[5px] opacity-80"
                  style={{ height: `${h}%`, background: "linear-gradient(180deg,#90d9cb,#54b9a7)" }}
                />
              ))}
            </div>
          </div>

          <div className="neu-card neu-card-hover p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#506078]">Total inspections</div>
                <div className="text-[10px] text-[#9aa5b4] mt-0.5">Recorded audio samples</div>
              </div>
              <div className="w-9 h-9 rounded-[13px] neu-inset grid place-items-center text-[#53bba9]">
                <CalendarCheck2 className="w-4 h-4" />
              </div>
            </div>
            <div className="font-display text-3xl font-extrabold tracking-tight mt-4 mb-1">
              {loading ? "—" : String(summary?.total_inspections ?? 0).padStart(2, "0")}
            </div>
            <div className="text-[10px] text-[#92a0b1]">
              Processed via <b className="text-[#53bba9]">Librosa + ML</b>
            </div>
            <div className="h-7 flex items-end gap-1 mt-3">
              {[30, 48, 42, 66, 57, 83, 96].map((h, i) => (
                <i
                  key={i}
                  className="flex-1 rounded-t-[5px] opacity-80"
                  style={{ height: `${h}%`, background: "linear-gradient(180deg,#91aaff,#5f7ee9)" }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: Anomaly Trend + Priority Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.55fr_0.9fr] gap-5">
        <article className="neu-card p-6 flex flex-col justify-between min-h-[320px]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[9px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
                Acoustic monitoring
              </div>
              <h3 className="text-sm font-extrabold text-[#43536b]">Anomaly trend across selected pump</h3>
              <p className="text-[11px] text-[#9aa5b4] mt-0.5">
                Isolation Forest screening score (0–100) over recent checks
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={trendPumpId}
                onChange={(e) => setTrendPumpId(e.target.value)}
                className="neu-inset rounded-[11px] px-3 py-2 text-[11px] font-bold text-[#68788e] bg-transparent outline-none"
                aria-label="Filter trend by pump"
              >
                <option value="">All pumps</option>
                {pumps.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.pump_code}
                  </option>
                ))}
              </select>
              <select
                value={trendLimit}
                onChange={(e) => setTrendLimit(Number(e.target.value))}
                className="neu-inset rounded-[11px] px-3 py-2 text-[11px] font-bold text-[#68788e] bg-transparent outline-none"
                aria-label="Trend time range"
              >
                <option value={7}>Last 7 checks</option>
                <option value={14}>Last 14 checks</option>
                <option value={30}>Last 30 checks</option>
              </select>
            </div>
          </div>

          <div className="flex items-baseline gap-2.5 mt-4">
            <strong className="font-display text-3xl font-extrabold tracking-tight">
              {latestScore !== null ? latestScore : "—"}
            </strong>
            <span className="text-[11px] text-[#9aa5b4]">latest screening score</span>
            {latestScore !== null && latestScore >= 48 && (
              <span className="text-[10px] font-extrabold text-[#4eae9d] bg-[#e2f2ed] px-2.5 py-1 rounded-[8px]">
                ↑ deviation flagged
              </span>
            )}
          </div>

          <div className="h-44 mt-3">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="neuArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6284ed" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6284ed" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 6" stroke="#d5dce7" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#99a4b3" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#99a4b3" }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#6284ed"
                    strokeWidth={3}
                    fill="url(#neuArea)"
                    dot={{ r: 3.5, fill: "#fff", stroke: "#6284ed", strokeWidth: 2.5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#9aa5b4]">
                No scored anomaly events available yet.
              </div>
            )}
          </div>
        </article>

        <article className="neu-card p-6 flex flex-col justify-between min-h-[320px]">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[9px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
                  Action first
                </div>
                <h3 className="text-sm font-extrabold text-[#43536b]">Priority queue</h3>
                <p className="text-[11px] text-[#9aa5b4] mt-0.5">Ranked by anomaly evidence and service context</p>
              </div>
              <div className="w-9 h-9 rounded-[13px] neu-inset grid place-items-center text-[#d99a4b] font-bold">
                ↗
              </div>
            </div>

            <div className="grid gap-2.5 mt-4">
              {queue.slice(0, 4).map((item) => (
                <Link
                  key={item.pump_id}
                  href={`/assets/${item.pump_id}`}
                  className="grid grid-cols-[36px_1fr_auto] items-center gap-2.5 p-2.5 rounded-[15px] neu-inset hover:translate-x-1 transition-transform"
                >
                  <span
                    className="w-9 h-9 rounded-[12px] neu-raised-sm grid place-items-center text-[#6682dd] text-sm"
                    style={{ background: "linear-gradient(145deg,#f8fbff,#dce5f2)" }}
                  >
                    ◉
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold text-[#4a5b73] truncate">
                      {item.pump_code} {item.is_demo_data && <DemoBadge />}
                    </span>
                    <span className="block text-[10px] text-[#98a4b3] truncate mt-0.5">
                      {item.households_dependent} households ·{" "}
                      {item.has_backup_storage ? `${item.storage_buffer_hours}h buffer` : "No backup"}
                    </span>
                  </span>
                  <StatusBadge value={item.priority_level} />
                </Link>
              ))}
              {queue.length === 0 && (
                <div className="text-xs text-[#9aa5b4] py-8 text-center">No pumps in priority queue.</div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-4 pt-2 text-[11px] text-[#5278ed] font-extrabold">
            <span>Configurable community-impact rules</span>
            <button onClick={handleExportQueueCsv} className="hover:underline">
              Export CSV ↗
            </button>
          </div>
        </article>
      </section>

      {/* Lower Grid: Closed-Loop Workflow + Work Orders */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.12fr_0.88fr] gap-5">
        <article className="neu-card p-6">
          <div className="text-[9px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Closed-loop maintenance
          </div>
          <h3 className="text-sm font-extrabold text-[#43536b]">From sound to service action</h3>
          <p className="text-[11px] text-[#9aa5b4] mt-0.5">
            A consistent field workflow creates a traceable evidence trail.
          </p>

          <div className="grid grid-cols-5 gap-2 mt-6 relative">
            <div className="hidden sm:block absolute left-[8%] right-[8%] top-[17px] border-t border-dashed border-[#b8c4d5]" />
            {[
              { num: "01", label: "Capture", desc: "Audio + context", done: true },
              { num: "02", label: "Quality check", desc: "Validate signal", done: true },
              { num: "03", label: "Compare", desc: "Asset baseline", done: false },
              { num: "04", label: "Prioritize", desc: "Service impact", done: false },
              { num: "05", label: "Verify", desc: "Repair + retest", done: false },
            ].map((s) => (
              <div key={s.num} className="relative z-10 text-center">
                <div
                  className={`w-9 h-9 mx-auto mb-2.5 rounded-[12px] neu-raised-sm grid place-items-center text-xs font-extrabold ${
                    s.done ? "text-[#429c8d]" : "text-[#5278ed]"
                  }`}
                  style={{
                    background: s.done
                      ? "linear-gradient(145deg,#dff4ed,#cfe9e1)"
                      : "linear-gradient(145deg,#f8fbff,#e0e7f1)",
                  }}
                >
                  {s.num}
                </div>
                <div className="text-[10px] font-extrabold text-[#5d6c82]">{s.label}</div>
                <div className="text-[9px] text-[#9aa5b4] mt-0.5">{s.desc}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 p-3 rounded-[12px] neu-inset text-[10px] leading-relaxed text-[#8a97a9]">
            <strong className="text-[#52647e]">Human confirmation stays in the loop.</strong> Poor-quality or
            out-of-protocol recordings should be re-recorded or inspected manually—not converted into a confident fault
            label.
          </div>
        </article>

        <article className="neu-card p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[9px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
                Operations
              </div>
              <h3 className="text-sm font-extrabold text-[#43536b]">Work orders</h3>
              <p className="text-[11px] text-[#9aa5b4] mt-0.5">Recent maintenance activity</p>
            </div>
            {canCreateWO && (
              <button
                onClick={() => setWoModalOpen(true)}
                className="text-xs font-extrabold text-[#5278ed] hover:underline"
              >
                ＋ Create
              </button>
            )}
          </div>

          <div className="grid gap-2.5 mt-4">
            {workOrders.slice(0, 4).map((wo) => (
              <Link
                key={wo.id}
                href={`/work-orders/${wo.id}`}
                className="flex items-center justify-between gap-3 p-3 rounded-[13px] neu-inset hover:translate-x-1 transition-transform"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#4c5d75]">
                    {wo.work_order_code} · Pump #{wo.pump_id}
                  </div>
                  <div className="text-[10px] text-[#98a4b4] truncate mt-0.5">{wo.reason}</div>
                </div>
                <StatusBadge value={wo.status} />
              </Link>
            ))}
            {workOrders.length === 0 && (
              <div className="text-xs text-[#9aa5b4] py-8 text-center">No work orders created yet.</div>
            )}
          </div>
        </article>
      </section>

      {/* Recent Inspections Table */}
      <section>
        <article className="neu-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="text-[9px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
                Field activity
              </div>
              <h3 className="text-sm font-extrabold text-[#43536b]">Recent inspections</h3>
              <p className="text-[11px] text-[#9aa5b4] mt-0.5">
                Live inspection records with quality classification and baseline screening output.
              </p>
            </div>
            <label className="flex items-center gap-2 rounded-[11px] px-3 py-2 neu-inset min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-[#8290a4]" />
              <input
                type="search"
                value={inspectionSearch}
                onChange={(e) => setInspectionSearch(e.target.value)}
                placeholder="Search pump or status…"
                className="bg-transparent border-0 outline-none text-xs text-[#52627a] w-full placeholder:text-[#a0aaba]"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                  <th className="py-3 px-3">Asset</th>
                  <th className="py-3 px-3">Recorded</th>
                  <th className="py-3 px-3">Quality</th>
                  <th className="py-3 px-3">Screening result</th>
                  <th className="py-3 px-3">Next action</th>
                  <th className="py-3 px-3 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
                {filteredInspections.slice(0, 8).map((insp) => {
                  const pumpCode = pumps.find((p) => p.id === insp.pump_id)?.pump_code || `Pump #${insp.pump_id}`;
                  return (
                    <tr key={insp.id} className="hover:bg-white/25 transition-colors">
                      <td className="py-3.5 px-3 font-extrabold text-[#41536c]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-[9px] neu-raised-sm grid place-items-center text-[#6782df]"
                            style={{ background: "linear-gradient(145deg,#f8fbff,#dce5f2)" }}
                          >
                            ◉
                          </span>
                          {pumpCode}
                          {insp.is_demo_data && <DemoBadge />}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">{new Date(insp.recorded_at).toLocaleString()}</td>
                      <td className="py-3.5 px-3">
                        <StatusBadge value={insp.audio_recording?.quality_report?.classification} />
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge value={insp.anomaly_event?.category} />
                      </td>
                      <td className="py-3.5 px-3">{insp.anomaly_event?.recommended_action || "Review"}</td>
                      <td className="py-3.5 px-3 text-right">
                        <Link
                          href={`/inspections/${insp.id}`}
                          className="text-xs font-extrabold text-[#5278ed] hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {filteredInspections.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#9aa5b4]">
                      No matching inspections found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      {/* Quick Upload Inspection Modal */}
      {inspModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#212f44]/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neu-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#1d2b40]">Start a new inspection</h3>
                <p className="text-xs text-[#8c99aa] mt-1">
                  Upload a pump audio recording for Librosa quality gating & Isolation Forest screening.
                </p>
              </div>
              <button
                onClick={() => setInspModalOpen(false)}
                className="w-8 h-8 rounded-[11px] neu-raised-sm grid place-items-center text-[#728198]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {quickMsg && (
              <div className="mb-3 p-2.5 rounded-xl bg-[#f6e5e5] text-[#be6769] text-xs font-semibold">
                {quickMsg}
              </div>
            )}
            <form onSubmit={handleQuickInspectionSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump asset</label>
                  <select
                    value={quickPumpId}
                    onChange={(e) => setQuickPumpId(Number(e.target.value))}
                    className="neu-input"
                  >
                    {pumps.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.pump_code} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Operating state</label>
                  <select
                    value={quickState}
                    onChange={(e) => setQuickState(e.target.value)}
                    className="neu-input"
                  >
                    <option value="RUNNING_NORMAL">Running under normal load</option>
                    <option value="RUNNING_UNDER_LOAD">Running under heavy load</option>
                    <option value="INTERMITTENT">Intermittent</option>
                    <option value="IDLE">Idle</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Distance (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={quickDist}
                    onChange={(e) => setQuickDist(Number(e.target.value))}
                    className="neu-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Orientation</label>
                  <input
                    type="text"
                    value={quickOrient}
                    onChange={(e) => setQuickOrient(e.target.value)}
                    className="neu-input"
                  />
                </div>
              </div>

              <div className="border border-dashed border-[#aebbd0] rounded-[15px] p-4 text-center bg-white/25">
                <strong className="block text-xs text-[#53657f] mb-1">Select audio file (WAV, MP3, M4A, WebM)</strong>
                <input
                  type="file"
                  required
                  accept=".wav,.mp3,.m4a,.webm,.ogg,.flac,audio/*"
                  onChange={(e) => setQuickFile(e.target.files?.[0] || null)}
                  className="text-xs mt-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setInspModalOpen(false)} className="neu-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={quickSubmitting || !quickFile} className="neu-btn-primary">
                  {quickSubmitting ? "Processing..." : "Upload & Screen →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Create Work Order Modal */}
      {woModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#212f44]/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neu-card w-full max-w-lg p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#1d2b40]">Create work order</h3>
                <p className="text-xs text-[#8c99aa] mt-1">Create a persistent maintenance work order.</p>
              </div>
              <button
                onClick={() => setWoModalOpen(false)}
                className="w-8 h-8 rounded-[11px] neu-raised-sm grid place-items-center text-[#728198]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWorkOrder} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump asset</label>
                  <select
                    value={woForm.pump_id}
                    onChange={(e) => setWoForm({ ...woForm, pump_id: Number(e.target.value) })}
                    className="neu-input"
                  >
                    {pumps.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.pump_code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Priority</label>
                  <select
                    value={woForm.priority}
                    onChange={(e) => setWoForm({ ...woForm, priority: e.target.value })}
                    className="neu-input"
                  >
                    <option value="HIGH PRIORITY">HIGH PRIORITY</option>
                    <option value="MEDIUM PRIORITY">MEDIUM PRIORITY</option>
                    <option value="LOW PRIORITY">LOW PRIORITY</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Inspection reason</label>
                <textarea
                  required
                  rows={2}
                  value={woForm.reason}
                  onChange={(e) => setWoForm({ ...woForm, reason: e.target.value })}
                  className="neu-input"
                  placeholder="Describe the acoustic evidence or service context..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setWoModalOpen(false)} className="neu-btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={woSubmitting} className="neu-btn-primary">
                  {woSubmitting ? "Saving..." : "Create work order →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
