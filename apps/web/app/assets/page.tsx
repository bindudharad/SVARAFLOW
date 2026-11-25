"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { DemoBadge, StatusBadge } from "@/components/StatusBadge";
import type { PumpAsset } from "@/lib/types";

export default function AssetsPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [assets, setAssets] = useState<PumpAsset[]>([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    pump_code: "",
    name: "",
    location: "",
    pump_type: "Submersible Centrifugal",
    households_dependent: 120,
    has_backup_storage: false,
    storage_buffer_hours: 0,
    description: "",
  });

  const canCreate = user && ["ADMINISTRATOR", "SYSTEM_OPERATOR", "MAINTENANCE_LEAD"].includes(user.role);

  const fetchAssets = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter) params.set("status", statusFilter);
    api
      .get<PumpAsset[]>(`/assets?${params.toString()}`)
      .then(setAssets)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAssets();
  }, [statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post("/assets", form);
      setShowModal(false);
      setForm({
        pump_code: "",
        name: "",
        location: "",
        pump_type: "Submersible Centrifugal",
        households_dependent: 120,
        has_backup_storage: false,
        storage_buffer_hours: 0,
        description: "",
      });
      fetchAssets();
    } catch (err: any) {
      setError(err?.message || "Failed to register pump");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[1.8px] uppercase font-extrabold text-[#8a97a9] mb-1">
            Asset Registry
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1d2b40]">
            Community Pump Registry
          </h1>
          <p className="text-xs sm:text-sm text-[#77859a] mt-0.5">
            Manage community water pumps, service dependency context, and asset-specific acoustic baselines.
          </p>
        </div>
        {canCreate && (
          <button onClick={() => setShowModal(true)} className="neu-btn-primary">
            <Plus className="w-4 h-4" />
            Register Pump
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="neu-card p-4 flex flex-col sm:flex-row gap-3 items-center">
        <label className="flex items-center gap-2 rounded-[12px] px-3.5 py-2.5 neu-inset flex-1 w-full">
          <Search className="w-4 h-4 text-[#8290a4]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchAssets()}
            placeholder="Search by Pump ID, name, or location…"
            className="bg-transparent border-0 outline-none text-xs text-[#52627a] w-full placeholder:text-[#a0aaba]"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="neu-input sm:w-52"
        >
          <option value="">All Statuses</option>
          <option value="STABLE">Stable</option>
          <option value="MONITORING">Monitoring</option>
          <option value="INSPECTION_REQUIRED">Inspection Required</option>
          <option value="UNDER_MAINTENANCE">Under Maintenance</option>
        </select>
        <button onClick={fetchAssets} className="neu-btn-secondary w-full sm:w-auto">
          Apply Filter
        </button>
      </div>

      {/* Table Card */}
      <div className="neu-card p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#d9e0e9] text-[10px] uppercase tracking-wider text-[#98a4b3] font-extrabold">
                <th className="py-3 px-3">Pump ID</th>
                <th className="py-3 px-3">Name & Type</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Households</th>
                <th className="py-3 px-3">Backup</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#cdd6e2]/60 text-xs text-[#627188]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#9aa5b4]">
                    Loading registered pump assets…
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#9aa5b4]">
                    No matching pump assets found.
                  </td>
                </tr>
              ) : (
                assets.map((p) => (
                  <tr key={p.id} className="hover:bg-white/25 transition-colors">
                    <td className="py-3.5 px-3 font-extrabold text-[#41536c]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-7 h-7 rounded-[9px] neu-raised-sm grid place-items-center text-[#6782df]"
                          style={{ background: "linear-gradient(145deg,#f8fbff,#dce5f2)" }}
                        >
                          ◉
                        </span>
                        <Link href={`/assets/${p.id}`} className="text-[#5278ed] hover:underline">
                          {p.pump_code}
                        </Link>
                        {p.is_demo_data && <DemoBadge />}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-extrabold text-[#1d2b40]">{p.name}</div>
                      <div className="text-[11px] text-[#9aa5b4]">{p.pump_type}</div>
                    </td>
                    <td className="py-3.5 px-3">{p.location}</td>
                    <td className="py-3.5 px-3 font-bold text-[#1d2b40]">{p.households_dependent}</td>
                    <td className="py-3.5 px-3">
                      {p.has_backup_storage ? (
                        <span className="text-[#53bba9] font-bold">{p.storage_buffer_hours}h buffer</span>
                      ) : (
                        <span className="text-[#d76c70] font-bold">No backup</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge value={p.status} />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <Link
                        href={`/assets/${p.id}`}
                        className="text-xs font-extrabold text-[#5278ed] hover:underline"
                      >
                        Open Details →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Pump Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#212f44]/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="neu-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#1d2b40]">Register New Pump Asset</h3>
                <p className="text-xs text-[#8c99aa] mt-1">
                  Add a pump asset with service dependency context to enable acoustic screening.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-[11px] neu-raised-sm grid place-items-center text-[#728198]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mb-3 p-2.5 rounded-[12px] bg-[#f6e5e5] text-[#be6769] text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump ID Code</label>
                  <input
                    required
                    value={form.pump_code}
                    onChange={(e) => setForm({ ...form, pump_code: e.target.value })}
                    placeholder="e.g., P-045"
                    className="neu-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump Type</label>
                  <input
                    required
                    value={form.pump_type}
                    onChange={(e) => setForm({ ...form, pump_type: e.target.value })}
                    className="neu-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Pump Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Ward 4 Booster Pump"
                  className="neu-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Location</label>
                <input
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Sector B Overhead Tank"
                  className="neu-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">
                    Households Dependent
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.households_dependent}
                    onChange={(e) => setForm({ ...form, households_dependent: Number(e.target.value) })}
                    className="neu-input"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">
                    Backup Buffer (Hours)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    disabled={!form.has_backup_storage}
                    value={form.storage_buffer_hours}
                    onChange={(e) => setForm({ ...form, storage_buffer_hours: Number(e.target.value) })}
                    className="neu-input disabled:opacity-50"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-bold text-[#506078] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.has_backup_storage}
                  onChange={(e) => setForm({ ...form, has_backup_storage: e.target.checked })}
                  className="rounded"
                />
                Backup storage tank available at this asset
              </label>

              <div>
                <label className="block text-[11px] font-extrabold text-[#66758c] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Notes on installation, physical access, or environment"
                  className="neu-input resize-y"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="neu-btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="neu-btn-primary">
                  Save Pump Asset →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
