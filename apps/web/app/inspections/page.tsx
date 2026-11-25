"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { api } from "@/services/api";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import type { Inspection } from "@/lib/types";

export default function InspectionsHistoryPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Inspection[]>("/inspections?limit=100")
      .then(setInspections)
      .finally(() => setLoading(false));
  }, []);

  const filtered = inspections.filter((i) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      String(i.id).includes(term) ||
      String(i.pump_id).includes(term) ||
      (i.operating_state && i.operating_state.toLowerCase().includes(term)) ||
      (i.anomaly_event?.category && i.anomaly_event.category.toLowerCase().includes(term)) ||
      (i.audio_recording?.quality_report?.classification &&
        i.audio_recording.quality_report.classification.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Inspection Log
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
            Field Inspection History
          </h1>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            Complete archive of acoustic recordings, quality classifications, and baseline anomaly screenings.
          </p>
        </div>
        <label className="flex items-center gap-2 rounded-[12px] px-3.5 py-2 neu-inset sm:w-72">
          <Search className="w-4 h-4 text-[#8290a4]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inspections…"
            className="bg-transparent border-0 outline-none text-xs text-[#52627a] w-full placeholder:text-[#a0aaba]"
          />
        </label>
      </div>

      <div className="neu-card p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                <th className="py-3 px-3">Inspection</th>
                <th className="py-3 px-3">Pump</th>
                <th className="py-3 px-3">Recorded At</th>
                <th className="py-3 px-3">Quality</th>
                <th className="py-3 px-3">Anomaly Category</th>
                <th className="py-3 px-3">Score</th>
                <th className="py-3 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#9aa5b4]">
                    Loading inspection records…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#9aa5b4]">
                    No inspection records found.
                  </td>
                </tr>
              ) : (
                filtered.map((i) => (
                  <tr key={i.id} className="hover:bg-white/25 transition-colors">
                    <td className="py-3.5 px-3 font-extrabold text-[#1d2b40]">
                      #{i.id} {i.is_demo_data && <DemoBadge />}
                    </td>
                    <td className="py-3.5 px-3">
                      <Link
                        href={`/assets/${i.pump_id}`}
                        className="font-extrabold text-[#5278ed] hover:underline"
                      >
                        Pump #{i.pump_id}
                      </Link>
                    </td>
                    <td className="py-3.5 px-3">{new Date(i.recorded_at).toLocaleString()}</td>
                    <td className="py-3.5 px-3">
                      <StatusBadge value={i.audio_recording?.quality_report?.classification} />
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge value={i.anomaly_event?.category} />
                    </td>
                    <td className="py-3.5 px-3 font-extrabold text-[#1d2b40]">
                      {i.anomaly_event?.anomaly_score !== null && i.anomaly_event?.anomaly_score !== undefined
                        ? `${(i.anomaly_event.anomaly_score * 100).toFixed(1)} / 100`
                        : "—"}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <Link
                        href={`/inspections/${i.id}`}
                        className="text-xs font-extrabold text-[#5278ed] hover:underline"
                      >
                        Audio & Features →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
