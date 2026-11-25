"use client";

import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/services/api";

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    Promise.all([api.get("/dashboard/analytics"), api.get("/dashboard/summary")]).then(
      ([a, s]) => {
        setAnalytics(a);
        setSummary(s);
      }
    );
  }, []);

  const trend = (analytics?.anomaly_trend || [])
    .filter((d: any) => d.anomaly_score !== null)
    .map((d: any) => ({
      date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      score: Number((d.anomaly_score * 100).toFixed(1)),
      pump: d.pump_code,
    }));

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
          Operational Intelligence
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
          Fleet Analytics & Performance
        </h1>
        <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
          Fleet-wide acoustic screening trajectory, work-order status distribution, and asset health breakdown.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="neu-card p-6">
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Throughput
          </div>
          <h2 className="text-sm font-extrabold text-[#1d2b40] mb-4">Work-Order Status Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.work_order_distribution || []}>
                <CartesianGrid strokeDasharray="4 6" stroke="#d5dce7" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#5278ed" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="neu-card p-6">
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Fleet Condition
          </div>
          <h2 className="text-sm font-extrabold text-[#1d2b40] mb-4">Pump Asset Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.pump_status_distribution || []}>
                <CartesianGrid strokeDasharray="4 6" stroke="#d5dce7" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#53bba9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="neu-card p-6">
        <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
          Historical Trend
        </div>
        <h2 className="text-sm font-extrabold text-[#1d2b40] mb-4">
          Fleet Anomaly Score Trajectory ({summary?.total_inspections ?? 0} total inspections recorded)
        </h2>
        <div className="h-72">
          {trend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="analyticsArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5278ed" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#5278ed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 6" stroke="#d5dce7" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#99a4b3" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#5278ed"
                  strokeWidth={2.5}
                  fill="url(#analyticsArea)"
                  dot={{ r: 3.5, fill: "#fff", stroke: "#5278ed", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-[#9aa5b4]">
              No scored anomaly events available yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
