"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import type { User } from "@/lib/types";

export default function SettingsPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [weights, setWeights] = useState({
    anomaly_severity_trend: 0.35,
    households_dependent: 0.25,
    storage_backup_condition: 0.2,
    repeat_issue_history: 0.1,
    technician_response_context: 0.1,
  });
  const [msg, setMsg] = useState<string | null>(null);

  const isAdmin = user?.role === "ADMINISTRATOR";

  useEffect(() => {
    api
      .get<any>("/settings")
      .then((s) => {
        if (s?.priority_weights?.value) setWeights(s?.priority_weights?.value);
      })
      .catch(() => {});

    if (isAdmin) {
      api.get<User[]>("/users").then(setUsers).catch(() => {});
      api.get<any[]>("/audit-logs?limit=50").then(setAuditLogs).catch(() => {});
    }
  }, [isAdmin]);

  const handleSaveWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await api.put("/settings/priority_weights", {
        value: weights,
        description: "Provisional community-impact priority weights",
      });
      setMsg("Priority engine weights saved successfully.");
    } catch (err: any) {
      setMsg(err?.message || "Failed to update settings.");
    }
  };

  const handleRoleChange = async (userId: number, role: string) => {
    await api.put(`/users/${userId}/role`, { role });
    const updated = await api.get<User[]>("/users");
    setUsers(updated);
    setMsg("User role updated successfully.");
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
          System Administration
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
          Settings & Administration
        </h1>
        <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
          User profiles, community-impact prioritization weights, RBAC permissions, and system audit trail.
        </p>
      </div>

      {msg && (
        <div className="p-3.5 rounded-[14px] neu-inset text-xs font-semibold text-[#5278ed]">
          {msg}
        </div>
      )}

      {/* Profile Card */}
      <div className="neu-card p-6 text-xs space-y-2">
        <h2 className="text-sm font-extrabold text-[#1d2b40]">Current Active Session</h2>
        <div className="text-[#627188]">
          Signed in as <strong className="text-[#1d2b40] font-extrabold">{user?.full_name}</strong> ({user?.email}) ·
          Role: <strong className="text-[#5278ed] font-extrabold">{user?.role}</strong>
        </div>
      </div>

      {/* Priority Weights */}
      <form onSubmit={handleSaveWeights} className="neu-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#1d2b40]">Community-Impact Prioritization Weights</h2>
          <p className="text-xs text-[#77859a] mt-0.5">
            Configurable weights used to score queue urgency. Must sum to 1.0 (Administrator only).
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
          {Object.entries(weights).map(([k, v]) => (
            <div key={k}>
              <label className="block text-[11px] font-extrabold text-[#66758c] mb-1 capitalize">
                {k.replace(/_/g, " ")}
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                disabled={!isAdmin}
                value={v}
                onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })}
                className="neu-input disabled:opacity-50"
              />
            </div>
          ))}
        </div>
        {isAdmin && (
          <button type="submit" className="neu-btn-primary">
            Save Priority Weights →
          </button>
        )}
      </form>

      {/* Admin: Users & Audit Logs */}
      {isAdmin && (
        <div className="space-y-6">
          <div className="neu-card p-6 overflow-hidden">
            <h2 className="text-sm font-extrabold text-[#1d2b40] mb-3">User Role Management (RBAC)</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/25 transition-colors">
                      <td className="py-3 px-3 font-extrabold text-[#1d2b40]">{u.full_name}</td>
                      <td className="py-3 px-3">{u.email}</td>
                      <td className="py-3 px-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="neu-input !py-1 text-xs w-48"
                        >
                          <option value="FIELD_TECHNICIAN">FIELD_TECHNICIAN</option>
                          <option value="SYSTEM_OPERATOR">SYSTEM_OPERATOR</option>
                          <option value="MAINTENANCE_LEAD">MAINTENANCE_LEAD</option>
                          <option value="ADMINISTRATOR">ADMINISTRATOR</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="neu-card p-6 overflow-hidden">
            <h2 className="text-sm font-extrabold text-[#1d2b40] mb-3">System Audit Trail</h2>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse min-w-[650px]">
                <thead>
                  <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                    <th className="py-2 px-3">Timestamp</th>
                    <th className="py-2 px-3">User</th>
                    <th className="py-2 px-3">Action</th>
                    <th className="py-2 px-3">Resource</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/25 transition-colors">
                      <td className="py-2.5 px-3 text-[#77859a] whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-[#1d2b40]">{log.user_email || "system"}</td>
                      <td className="py-2.5 px-3 font-extrabold text-[#5278ed]">{log.action}</td>
                      <td className="py-2.5 px-3 text-[#627188]">
                        {log.resource_type} #{log.resource_id}
                      </td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#9aa5b4]">
                        No audit logs recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
