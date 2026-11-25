"use client";

import React from "react";

const STYLE_MAP: Record<string, string> = {
  STABLE: "bg-[#def0eb] text-[#4a9e90]",
  NORMAL: "bg-[#def0eb] text-[#4a9e90]",
  ACCEPTABLE: "bg-[#def0eb] text-[#4a9e90]",
  ACTIVE: "bg-[#def0eb] text-[#4a9e90]",
  VERIFIED: "bg-[#def0eb] text-[#4a9e90]",
  CLOSED: "bg-[#e1e7f0] text-[#5c6d84]",
  UPLOADED: "bg-[#def0eb] text-[#4a9e90]",
  "LOW PRIORITY": "bg-[#def0eb] text-[#4a9e90]",

  MONITORING: "bg-[#f7ecd9] text-[#b47b36]",
  WARNING: "bg-[#f7ecd9] text-[#b47b36]",
  MILD_DEVIATION: "bg-[#f7ecd9] text-[#b47b36]",
  BUILDING: "bg-[#f7ecd9] text-[#b47b36]",
  "MEDIUM PRIORITY": "bg-[#f7ecd9] text-[#b47b36]",
  "NEEDS RECALIBRATION": "bg-[#f7ecd9] text-[#b47b36]",
  PENDING: "bg-[#f7ecd9] text-[#b47b36]",
  "RETRY REQUIRED": "bg-[#f7ecd9] text-[#b47b36]",
  ASSIGNED: "bg-[#e2ebff] text-[#5278ed]",
  "IN PROGRESS": "bg-[#e2ebff] text-[#5278ed]",
  "REPAIR COMPLETED": "bg-[#eae6ff] text-[#6d5dd3]",
  UPLOADING: "bg-[#e2ebff] text-[#5278ed]",

  INSPECTION_REQUIRED: "bg-[#f6e5e5] text-[#be6769]",
  SIGNIFICANT_DEVIATION: "bg-[#f6e5e5] text-[#be6769]",
  REJECTED: "bg-[#f6e5e5] text-[#be6769]",
  REJECTED_AUDIO: "bg-[#f6e5e5] text-[#be6769]",
  "HIGH PRIORITY": "bg-[#f6e5e5] text-[#be6769]",
  FAILED: "bg-[#f6e5e5] text-[#be6769]",

  UNDER_MAINTENANCE: "bg-[#eae6ff] text-[#6d5dd3]",
  OPEN: "bg-[#f6e5e5] text-[#be6769]",
  "NOT CREATED": "bg-[#e1e7f0] text-[#5c6d84]",
  INSUFFICIENT_DATA: "bg-[#e1e7f0] text-[#5c6d84]",
  "INSUFFICIENT EVIDENCE": "bg-[#e1e7f0] text-[#5c6d84]",
};

export function StatusBadge({ value }: { value?: string | null }) {
  const label = value || "UNKNOWN";
  const cls = STYLE_MAP[label] || "bg-[#e1e7f0] text-[#5c6d84]";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-[8px] text-[10px] font-extrabold tracking-wide whitespace-nowrap ${cls}`}
    >
      {label.replace(/_/g, " ")}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      title="Illustrative demonstration data — not a real field pump"
      className="inline-flex items-center px-2 py-0.5 rounded-[7px] text-[9px] font-extrabold tracking-wider bg-[#e1e7f0] text-[#51627a]"
    >
      SIMULATED DEMO
    </span>
  );
}
