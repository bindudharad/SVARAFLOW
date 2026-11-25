"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/services/api";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import type { AnomalyEvent, PumpAsset } from "@/lib/types";

export default function AnomalyAnalysisPage() {
  const [pumps, setPumps] = useState<PumpAsset[]>([]);
  const [selectedPumpId, setSelectedPumpId] = useState<string>("");
  const [events, setEvents] = useState<AnomalyEvent[]>([]);

  useEffect(() => {
    api.get<PumpAsset[]>("/assets").then(setPumps);
  }, []);

  useEffect(() => {
    const q = selectedPumpId ? `?pump_id=${selectedPumpId}` : "";
    api.get<AnomalyEvent[]>(`/anomalies${q}`).then(setEvents);
  }, [selectedPumpId]);

  const chartData = [...events]
    .reverse()
    .filter((e) => e.anomaly_score !== null)
    .map((e) => ({
      date: new Date(e.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: Number(((e.anomaly_score || 0) * 100).toFixed(1)),
      category: e.category,
    }));

  const repeatedCount = events.filter((e) => e.is_repeated_deviation).length;
  const insufficientCount = events.filter((e) => e.category === "INSUFFICIENT_DATA").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Predictive Screening
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
            Anomaly Trend Analysis
          </h1>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            Track acoustic deviations over time and distinguish isolated deviations from persistent trends.
          </p>
        </div>
        <select
          value={selectedPumpId}
          onChange={(e) => setSelectedPumpId(e.target.value)}
          className="neu-input sm:w-64"
        >
          <option value="">All Pumps</option>
          {pumps.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.pump_code} — {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="neu-card neu-card-hover p-5">
          <div className="text-xs font-extrabold text-[#506078]">Total Screening Events</div>
          <div className="font-display text-3xl font-extrabold text-[#1d2b40] mt-2">{events.length}</div>
          <div className="text-[10px] text-[#9aa5b4] mt-1">Screened via Isolation Forest</div>
        </div>
        <div className="neu-card neu-card-hover p-5">
          <div className="text-xs font-extrabold text-[#506078]">Repeated Deviations</div>
          <div className="font-display text-3xl font-extrabold text-[#d76c70] mt-2">{repeatedCount}</div>
          <div className="text-[10px] text-[#9aa5b4] mt-1">Multiple consecutive outlier scores</div>
        </div>
        <div className="neu-card neu-card-hover p-5">
          <div className="text-xs font-extrabold text-[#506078]">Insufficient Baseline</div>
          <div className="font-display text-3xl font-extrabold text-[#b47b36] mt-2">{insufficientCount}</div>
          <div className="text-[10px] text-[#9aa5b4] mt-1">Awaiting approved baseline samples</div>
        </div>
      </div>

      {/* Trend Chart */}
      <div className="neu-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-extrabold text-[#1d2b40]">
            Anomaly Score Trajectory (0–100)
          </h2>
          <div className="flex items-center gap-3 text-[11px] text-[#77859a]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#d99a4b]" /> Mild Threshold (42)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#d76c70]" /> Significant Threshold (65)
            </span>
          </div>
        </div>

        <div className="h-72">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="4 6" stroke="#d5dce7" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <Tooltip />
                <ReferenceLine y={65} stroke="#d76c70" strokeDasharray="4 4" />
                <ReferenceLine y={42} stroke="#d99a4b" strokeDasharray="4 4" />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#5278ed"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#fff", stroke: "#5278ed", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-[#9aa5b4]">
              No scored anomaly events for this pump selection.
            </div>
          )}
        </div>
      </div>

      {/* Events List */}
      <div className="neu-card p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Pump</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Score</th>
                <th className="py-3 px-3">Pattern</th>
                <th className="py-3 px-3">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-white/25 transition-colors">
                  <td className="py-3.5 px-3 text-[#77859a] whitespace-nowrap">
                    {new Date(ev.created_at).toLocaleDateString()}
                    {ev.is_demo_data && <div className="mt-1"><DemoBadge /></div>}
                  </td>
                  <td className="py-3.5 px-3 font-extrabold text-[#1d2b40]">
                    <Link href={`/assets/${ev.pump_id}`} className="text-[#5278ed] hover:underline">
                      Pump #{ev.pump_id}
                    </Link>
                  </td>
                  <td className="py-3.5 px-3"><StatusBadge value={ev.category} /></td>
                  <td className="py-3.5 px-3 font-extrabold text-[#1d2b40]">
                    {ev.anomaly_score !== null && ev.anomaly_score !== undefined
                      ? `${(ev.anomaly_score * 100).toFixed(1)}`
                      : "—"}
                  </td>
                  <td className="py-3.5 px-3 text-xs">
                    {ev.is_repeated_deviation ? (
                      <span className="text-[#be6769] font-extrabold">Repeated Deviation</span>
                    ) : ev.category === "NORMAL" ? (
                      <span className="text-[#4a9e90] font-extrabold">Stable</span>
                    ) : (
                      <span className="text-[#77859a]">Single Screening</span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#506078] max-w-md leading-relaxed">
                    {ev.explanation}
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#9aa5b4]">
                    No anomaly screening events recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
