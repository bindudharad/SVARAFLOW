"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import type { PumpAsset, User, WorkOrder } from "@/lib/types";

export default function WorkOrdersPage() {
  const { user } = useAuth();
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [pumps, setPumps] = useState<PumpAsset[]>([]);
  const [techs, setTechs] = useState<User[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    pump_id: 0,
    priority: "HIGH PRIORITY",
    assigned_technician_id: "",
    reason: "",
    instructions: "",
  });

  const canCreate =
    user && ["ADMINISTRATOR", "SYSTEM_OPERATOR", "MAINTENANCE_LEAD"].includes(user.role);

  const load = () => {
    api.get<WorkOrder[]>("/work-orders").then(setWorkOrders);
  };

  useEffect(() => {
    load();
    api.get<PumpAsset[]>("/assets").then((ps) => {
      setPumps(ps);
      if (ps.length > 0) setForm((f) => ({ ...f, pump_id: ps[0].id }));
    });
    if (canCreate) {
      api.get<User[]>("/users?role=FIELD_TECHNICIAN").then(setTechs).catch(() => {});
    }
  }, [canCreate]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/work-orders", {
      pump_id: form.pump_id,
      priority: form.priority,
      assigned_technician_id: form.assigned_technician_id ? Number(form.assigned_technician_id) : null,
      reason: form.reason,
      instructions: form.instructions || null,
    });
    setShowModal(false);
    setForm((f) => ({ ...f, reason: "", instructions: "" }));
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Maintenance Operations
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
            Maintenance Work Orders
          </h1>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            Track technician assignments, physical inspection findings, repairs, and post-repair acoustic verification.
          </p>
        </div>
        {canCreate && (
          <button onClick={() => setShowModal(true)} className="neu-btn-primary">
            <Plus className="w-4 h-4" />
            New Work Order
          </button>
        )}
      </div>

      <div className="neu-card p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                <th className="py-3 px-3">Code</th>
                <th className="py-3 px-3">Pump</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Reason</th>
                <th className="py-3 px-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
              {workOrders.map((wo) => (
                <tr key={wo.id} className="hover:bg-white/25 transition-colors">
                  <td className="py-3.5 px-3 font-extrabold text-[#1d2b40]">
                    {wo.work_order_code}
                    {wo.is_demo_data && <span className="ml-2"><DemoBadge /></span>}
                  </td>
                  <td className="py-3.5 px-3">
                    <Link href={`/assets/${wo.pump_id}`} className="font-extrabold text-[#5278ed] hover:underline">
                      Pump #{wo.pump_id}
                    </Link>
                  </td>
                  <td className="py-3.5 px-3"><StatusBadge value={wo.priority} /></td>
                  <td className="py-3.5 px-3"><StatusBadge value={wo.status} /></td>
                  <td className="py-3.5 px-3 text-[#506078] max-w-md truncate">{wo.reason}</td>
                  <td className="py-3.5 px-3 text-right">
                    <Link
                      href={`/work-orders/${wo.id}`}
                      className="text-xs font-extrabold text-[#5278ed] hover:underline"
                    >
                      Open Workflow →
                    </Link>
                  </td>
                </tr>
              ))}
              {workOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#9aa5b4]">
                    No work orders created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#212f44]/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neu-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#1d2b40]">Create Work Order</h3>
                <p className="text-xs text-[#8c99aa] mt-1">Assign maintenance task based on acoustic anomaly evidence.</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-[11px] neu-raised-sm grid place-items-center text-[#728198]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump Asset</label>
                <select
                  value={form.pump_id}
                  onChange={(e) => setForm({ ...form, pump_id: Number(e.target.value) })}
                  className="neu-input"
                >
                  {pumps.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.pump_code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="neu-input"
                  >
                    <option value="HIGH PRIORITY">HIGH PRIORITY</option>
                    <option value="MEDIUM PRIORITY">MEDIUM PRIORITY</option>
                    <option value="LOW PRIORITY">LOW PRIORITY</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Assign Technician</label>
                  <select
                    value={form.assigned_technician_id}
                    onChange={(e) => setForm({ ...form, assigned_technician_id: e.target.value })}
                    className="neu-input"
                  >
                    <option value="">Unassigned</option>
                    {techs.map((t) => (
                      <option key={t.id} value={String(t.id)}>
                        {t.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Inspection Reason</label>
                <textarea
                  required
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Describe acoustic deviation or maintenance trigger"
                  className="neu-input resize-y"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Instructions</label>
                <textarea
                  rows={2}
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  placeholder="Special instructions, safety gear, or access notes"
                  className="neu-input resize-y"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="neu-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="neu-btn-primary">
                  Create Work Order →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
