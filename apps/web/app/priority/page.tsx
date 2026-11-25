"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Wrench } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import type { PriorityQueueItem } from "@/lib/types";

export default function PriorityQueuePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [queue, setQueue] = useState<PriorityQueueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<PriorityQueueItem[]>("/priority-queue")
      .then(setQueue)
      .finally(() => setLoading(false));
  }, []);

  const canCreateWO =
    user && ["ADMINISTRATOR", "SYSTEM_OPERATOR", "MAINTENANCE_LEAD"].includes(user.role);

  const handleCreateWorkOrder = async (item: PriorityQueueItem) => {
    const wo = await api.post<any>("/work-orders", {
      pump_id: item.pump_id,
      priority: item.priority_level === "INSUFFICIENT EVIDENCE" ? "MEDIUM PRIORITY" : item.priority_level,
      reason: `Priority Queue (${item.priority_score.toFixed(1)}/100): ${item.recommended_action}`,
    });
    router.push(`/work-orders/${wo.id}`);
  };

  const handleExportCsv = () => {
    const rows = [
      ["Rank", "Pump Code", "Name", "Location", "Priority Level", "Score", "Households", "Backup", "Recommended Action"],
      ...queue.map((item, idx) => [
        String(idx + 1),
        item.pump_code,
        item.pump_name,
        item.location,
        item.priority_level,
        item.priority_score.toFixed(1),
        String(item.households_dependent),
        item.has_backup_storage ? `${item.storage_buffer_hours}h` : "No backup",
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Prioritization Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
            Community-Impact Priority Queue
          </h1>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5 max-w-3xl">
            Transparent rule-based scoring combining acoustic anomaly trend (35%), households served (25%), backup storage
            buffer (20%), repeat issue history (10%), and technician response context (10%).
          </p>
        </div>
        <button onClick={handleExportCsv} className="neu-btn-secondary shrink-0">
          <Download className="w-4 h-4" />
          Export CSV ↗
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-[#77859a] py-12 text-center neu-card">
          Calculating priority rankings from fleet database…
        </div>
      ) : queue.length === 0 ? (
        <div className="text-sm text-[#77859a] py-12 text-center neu-card">
          No pump assets currently evaluated in priority queue.
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item, idx) => (
            <div key={item.pump_id} className="neu-card p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className="w-10 h-10 rounded-[14px] neu-raised-sm grid place-items-center text-sm font-extrabold text-[#1d2b40]"
                    style={{ background: "linear-gradient(145deg,#f8fbff,#dce5f2)" }}
                  >
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/assets/${item.pump_id}`}
                        className="text-base font-extrabold text-[#1d2b40] hover:text-[#5278ed] transition-colors"
                      >
                        {item.pump_code} — {item.pump_name}
                      </Link>
                      <StatusBadge value={item.priority_level} />
                      {item.is_demo_data && <DemoBadge />}
                    </div>
                    <div className="text-xs text-[#77859a] mt-0.5">
                      {item.location} · <strong className="text-[#51627a]">{item.households_dependent}</strong> households ·{" "}
                      {item.has_backup_storage ? (
                        <span className="text-[#53bba9] font-bold">{item.storage_buffer_hours}h backup buffer</span>
                      ) : (
                        <span className="text-[#d76c70] font-bold">No backup storage</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-[#9aa5b4] font-extrabold">
                      Priority Score
                    </div>
                    <div className="font-display text-2xl font-extrabold text-[#1d2b40]">
                      {item.priority_score.toFixed(1)}{" "}
                      <span className="text-xs font-bold text-[#9aa5b4]">/ 100</span>
                    </div>
                  </div>
                  {canCreateWO && (
                    <button onClick={() => handleCreateWorkOrder(item)} className="neu-btn-primary">
                      <Wrench className="w-3.5 h-3.5" />
                      Create Work Order
                    </button>
                  )}
                </div>
              </div>

              {/* Factor Breakdown */}
              {Object.keys(item.factor_breakdown || {}).length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-[#d9e0e9]">
                  {Object.entries(item.factor_breakdown).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-[12px] neu-inset text-xs space-y-1">
                      <div className="font-extrabold text-[#506078] capitalize">
                        {k.replace(/_/g, " ")}
                      </div>
                      <div className="text-sm font-extrabold text-[#5278ed]">
                        +{v.weighted_contribution.toFixed(1)} pts
                      </div>
                      <div className="text-[11px] text-[#77859a] leading-tight">{v.note}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
