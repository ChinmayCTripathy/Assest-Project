"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { DateInput } from "@/app/components/DateInput";
import { formatINR } from "@/app/lib/formatters";

type ScheduleEntry = {
  id: string;
  assetId: string;
  assetName?: string;
  date: string;
  priority: string;
  notes: string;
  createdBy?: string;
};

export default function AmcListPage() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [amcList, setAmcList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [detailAsset, setDetailAsset] = useState<any | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [renewEnd, setRenewEnd] = useState("");
  const [renewCost, setRenewCost] = useState("");
  const [showAddAmc, setShowAddAmc] = useState(false);
  const [newAmc, setNewAmc] = useState({ asset: "", assetId: "", vendor: "", contact: "", cost: "", start: "", end: "" });
  const [addAmcError, setAddAmcError] = useState<string | null>(null);
  const [renewError, setRenewError] = useState<string | null>(null);
  const [allAssets, setAllAssets] = useState<any[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isIdLocked, setIsIdLocked] = useState(false);
  const [role, setRole] = useState("admin");
  const detailModalRef = useRef<HTMLDivElement>(null);

  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setRole(sessionStorage.getItem("userRole") || "admin");
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const amcRes = await fetch(`${base}/maintenance/amc`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!amcRes.ok) throw new Error("Failed to load AMCs");
        const amcData = await amcRes.json();
        setAmcList(amcData || []);

        const res = await fetch(`${base}/maintenance/schedule`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!res.ok) throw new Error("Failed to load schedule");
        const data = await res.json();
        setSchedule(data || []);

        const assetRes = await fetch(`${base}/assets?pageSize=1000`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (assetRes.ok) {
          const assetData = await assetRes.json();
          const assetsRaw = Array.isArray(assetData) ? assetData : assetData.data || [];

          // Normalize API response (snake_case) to frontend expected format
          const assets = assetsRaw.map((a: any) => ({
            ...a,
            id: a.id || a.asset_id,
            name: a.name || a.asset_name,
            location: a.location || a.location_name
          }));
          setAllAssets(assets);
        }
      } catch (err: any) {
        setError(err.message || "Failed to load schedule");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base]);

  // Search + Filter Logic
  const filteredAmc = useMemo(() => {
    return amcList.filter((amc) => {
      const matchesSearch = !searchQuery.trim()
        ? true
        : (amc.asset || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (amc.assetId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (amc.vendor || "").toLowerCase().includes(searchQuery.toLowerCase());

      const statusMatch = statusFilter
        ? statusFilter === "active"
          ? amc.status.includes("active")
          : statusFilter === "expiring"
            ? amc.status.includes("expiring")
            : amc.status.includes("expired")
        : true;

      const startOk = fromDate ? new Date(amc.start).getTime() >= new Date(fromDate).getTime() : true;
      const endOk = toDate ? new Date(amc.end).getTime() <= new Date(toDate).getTime() : true;

      return matchesSearch && statusMatch && startOk && endOk;
    });
  }, [amcList, searchQuery, statusFilter, fromDate, toDate]);

  const globalSummary = useMemo(() => ({
    total: amcList.length,
    active: amcList.filter(a => a.status.includes("active")).length,
    expiring: amcList.filter(a => a.status.includes("expiring")).length,
    expired: amcList.filter(a => a.status.includes("expired")).length,
  }), [amcList]);

  const summary = [
    { label: "Total AMCs", value: globalSummary.total },
    { label: "Active Contracts", value: globalSummary.active },
    { label: "Expiring Soon", value: globalSummary.expiring, helper: "<30 days" },
    { label: "Expired", value: globalSummary.expired },
  ];

  const handleAssetNameChange = (val: string) => {
    setNewAmc(prev => ({ ...prev, asset: val }));

    if (val.trim()) {
      const existingAmcIds = new Set(amcList.map(a => a.assetId));
      const existingAmcNames = new Set(amcList.map(a => a.asset));

      const matches = allAssets.filter(a => {
        const nameMatch = a.name && a.name.toLowerCase().includes(val.toLowerCase());
        const notHasAmc = !existingAmcIds.has(a.id) && !existingAmcNames.has(a.name);
        return nameMatch && notHasAmc;
      });
      setFilteredAssets(matches);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }

    setIsIdLocked(false);
  };

  const handleAssetSelect = (asset: any) => {
    setNewAmc(prev => ({ ...prev, asset: asset.name, assetId: asset.id }));
    setIsIdLocked(true);
    setShowSuggestions(false);
  };

  const handleAssetIdChange = (val: string) => {
    setNewAmc(prev => ({ ...prev, assetId: val }));

    if (!newAmc.asset.trim()) {
      const match = allAssets.find(a => a.id === val);
      if (match) {
        setNewAmc(prev => ({ ...prev, asset: match.name, assetId: val }));
      }
    }
  };

  const handleRemoveAmc = async (assetId: string) => {
    if (!confirm("Are you sure you want to remove this AMC?")) return;
    try {
      const res = await fetch(`${base}/maintenance/amc/${assetId}`, {
        method: "DELETE",
        headers: { "ngrok-skip-browser-warning": "true", "x-user-email": sessionStorage.getItem("userEmail") || "" }
      });
      if (!res.ok) throw new Error("Failed to delete");

      setAmcList(prev => prev.filter(a => a.assetId !== assetId));
    } catch (err) {
      alert("Failed to remove AMC");
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (detailModalRef.current && !detailModalRef.current.contains(event.target as Node)) {
        setDetailAsset(null);
      }
    }
    if (detailAsset) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [detailAsset]);

  return (
    <div className="space-y-4">
      <PageHeader title="AMC List" subtitle="Annual Maintenance Contracts overview" backHref="/admin/dashboard" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
            {"helper" in item && item.helper && <p className="text-xs text-slate-500">{item.helper}</p>}
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold text-slate-900">AMC Contracts ({filteredAmc.length})</h3>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <input
              type="text"
              placeholder="Search by Asset Name, ID or Vendor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-80 rounded-lg border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Filters
              </button>
              {role !== "auditor" && (
                <button
                  onClick={() => {
                    setAddAmcError(null);
                    setShowAddAmc(true);
                  }}
                  className="self-start rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
                >
                  + Add New AMC
                </button>
              )}
            </div>
          </div>
        </div>
        {showFilters && (
          <div className="mt-2 grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-2 lg:grid-cols-4">
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="expiring">Expiring Soon</option>
              <option value="expired">Expired</option>
            </select>
            <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2">Asset ID</th>
                <th className="px-2 py-2">Vendor</th>
                <th className="px-2 py-2">Start Date</th>
                <th className="px-2 py-2">End Date</th>
                <th className="px-2 py-2">Days Left</th>
                <th className="px-2 py-2">Annual Cost</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAmc.map((amc) => (
                <tr key={amc.assetId || amc.asset} className="text-slate-800">
                  <td className="px-2 py-2">{amc.asset}</td>
                  <td className="px-2 py-2">{amc.assetId || "-"}</td>
                  <td className="px-2 py-2">{amc.vendor}</td>
                  <td className="px-2 py-2">{amc.start}</td>
                  <td className="px-2 py-2">{amc.end}</td>
                  <td className="px-2 py-2">{amc.daysLeft}</td>
                  <td className="px-2 py-2">{formatINR(amc.cost)}</td>
                  <td className="px-2 py-2">
                    <Badge label={amc.status} tone={amc.status.includes("expired") ? "critical" : amc.status.includes("expiring") ? "high" : "low"} />
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setDetailAsset(amc);
                          setRenewEnd("");
                          setRenewCost("");
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {amc.status === "expired" && role !== "auditor" ? "Renew" : "View Details"}
                      </button>
                      {role === "admin" && (
                        <button
                          onClick={() => handleRemoveAmc(amc.assetId)}
                          className="rounded-lg bg-rose-50 border border-rose-100 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {detailAsset && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4">
          <div
            ref={detailModalRef}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">AMC Detail</p>
                <p className="text-lg font-semibold text-slate-900">{detailAsset.asset}</p>
              </div>
              <button
                onClick={() => setDetailAsset(null)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p><span className="font-semibold">Vendor:</span> {detailAsset.vendor}</p>
              <p><span className="font-semibold">Contact:</span> {detailAsset.contact || "N/A"}</p>
              <p>
                <span className="font-semibold">Start:</span> {detailAsset.start} &nbsp; | &nbsp;
                <span className="font-semibold">End:</span> {detailAsset.end}
              </p>
              <p><span className="font-semibold">Annual Cost:</span> {formatINR(detailAsset.cost)}</p>
              <p><span className="font-semibold">Status:</span> {detailAsset.status}</p>
              <p><span className="font-semibold">Days Left:</span> {detailAsset.daysLeft}</p>
              {(() => {
                const asset = allAssets.find(a => (detailAsset.assetId && a.id === detailAsset.assetId) || a.name === detailAsset.asset);
                if (asset) {
                  const val = asset.unit_cost_inr || asset.value;
                  const qty = asset.quantity || 1;
                  const total = val * qty;

                  return (
                    <>
                      <p><span className="font-semibold">Asset Value (per unit):</span> {formatINR(val)}</p>
                      {qty > 1 && (
                        <>
                          <p><span className="font-semibold">Quantity:</span> {qty}</p>
                          <p><span className="font-semibold">Total Asset Value:</span> {formatINR(total)}</p>
                        </>
                      )}
                    </>
                  );
                }
                return null;
              })()}
            </div>

            {detailAsset.status?.includes("expired") && role !== "auditor" && (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-200 p-3">
                <p className="text-sm font-semibold text-slate-800">Renew AMC</p>
                <DateInput value={renewEnd} onChange={(e) => setRenewEnd(e.target.value)} />
                <input
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Annual Cost (optional)"
                  value={renewCost}
                  onChange={(e) => setRenewCost(e.target.value)}
                />
                <button
                  disabled={renewing || !renewEnd}
                  onClick={async () => {
                    // Renew logic placeholder
                  }}
                  className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {renewing ? "Saving..." : "Renew"}
                </button>
                {renewError && <p className="text-xs text-rose-600">{renewError}</p>}
              </div>
            )}
          </div>
        </div>
      )}

      {showAddAmc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => {
            setAddAmcError(null);
            setShowAddAmc(false);
            setNewAmc({ asset: "", assetId: "", vendor: "", contact: "", cost: "", start: "", end: "" });
            setShowSuggestions(false);
            setIsIdLocked(false);
          }}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Add New AMC</h3>
              <button
                className="text-sm text-slate-600 hover:text-slate-800"
                onClick={() => {
                  setAddAmcError(null);
                  setShowAddAmc(false);
                  setNewAmc({ asset: "", assetId: "", vendor: "", contact: "", cost: "", start: "", end: "" });
                  setShowSuggestions(false);
                  setIsIdLocked(false);
                }}
              >
                ✕ Close
              </button>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2 relative">
                <label className="text-sm font-semibold text-slate-800">Asset Name</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newAmc.asset}
                  onChange={(e) => handleAssetNameChange(e.target.value)}
                  onFocus={() => {
                    if (newAmc.asset) setShowSuggestions(true);
                  }}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  autoComplete="off"
                  placeholder="Type to search assets..."
                />
                {showSuggestions && (
                  <ul className="absolute z-[60] mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-100 bg-white shadow-lg">
                    {filteredAssets.length > 0 ? (
                      filteredAssets.map((a) => (
                        <li
                          key={a.id}
                          className="cursor-pointer px-4 py-2 text-sm hover:bg-slate-50 border-b border-slate-50 last:border-0"
                          onMouseDown={() => handleAssetSelect(a)}
                        >
                          <div className="font-medium text-slate-900">{a.name}</div>
                          <div className="text-xs text-slate-500">{a.id} • {a.location}</div>
                        </li>
                      ))
                    ) : (
                      <li className="px-4 py-2 text-sm text-slate-500 italic">No matches found</li>
                    )}
                  </ul>
                )}
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">Asset ID</label>
                <input
                  className={`mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm ${isIdLocked ? "bg-slate-100 text-slate-500" : "bg-white"}`}
                  value={newAmc.assetId}
                  onChange={(e) => handleAssetIdChange(e.target.value)}
                  readOnly={isIdLocked}
                  placeholder="Auto-fills from selection"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">Vendor</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newAmc.vendor}
                  onChange={(e) => setNewAmc({ ...newAmc, vendor: e.target.value })}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">Vendor Contact</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newAmc.contact}
                  onChange={(e) => setNewAmc({ ...newAmc, contact: e.target.value })}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">Annual Cost</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={newAmc.cost}
                  onChange={(e) => setNewAmc({ ...newAmc, cost: e.target.value })}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">Start Date</label>
                <DateInput value={newAmc.start} onChange={(e) => setNewAmc({ ...newAmc, start: e.target.value })} />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">End Date</label>
                <DateInput value={newAmc.end} onChange={(e) => setNewAmc({ ...newAmc, end: e.target.value })} />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                onClick={() => {
                  setAddAmcError(null);
                  setShowAddAmc(false);
                  setNewAmc({ asset: "", assetId: "", vendor: "", contact: "", cost: "", start: "", end: "" });
                  setShowSuggestions(false);
                  setIsIdLocked(false);
                }}
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white"
                onClick={async () => {
                  try {
                    setAddAmcError(null);
                    if (!newAmc.asset.trim() || !newAmc.assetId.trim() || !newAmc.vendor.trim() || !newAmc.contact.trim() || !newAmc.cost.trim() || !newAmc.start || !newAmc.end) {
                      setAddAmcError("All fields are required.");
                      return;
                    }
                    const res = await fetch(`${base}/maintenance/amc`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
                      body: JSON.stringify(newAmc),
                    });
                    if (!res.ok) throw new Error("Failed to add AMC");
                    const data = await res.json();
                    if (data?.amc) {
                      setAmcList((prev) => [data.amc, ...prev]);
                    }
                    // Success: close and reset
                    setNewAmc({ asset: "", assetId: "", vendor: "", contact: "", cost: "", start: "", end: "" });
                    setShowAddAmc(false);
                    setShowSuggestions(false);
                    setIsIdLocked(false);
                  } catch (err) {
                    setAddAmcError("Failed to add AMC");
                  }
                }}
              >
                Add AMC
              </button>
            </div>

            {addAmcError && <p className="mt-2 text-xs text-rose-600">{addAmcError}</p>}
          </div>
        </div>
      )}

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Scheduled Services</h3>
          {role !== "auditor" && (
            <a className="text-sm font-semibold text-[#00133c]" href="/admin/maintenance/schedule-service">
              + Schedule Service
            </a>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
        {loading ? (
          <p className="mt-2 text-sm text-slate-500">Loading...</p>
        ) : schedule.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No scheduled services yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-2">Asset ID</th>
                  <th className="px-2 py-2">Asset Name</th>
                  <th className="px-2 py-2">Date</th>
                  <th className="px-2 py-2">Priority</th>
                  <th className="px-2 py-2">Notes</th>
                  <th className="px-2 py-2">Created By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedule.map((s) => (
                  <tr key={s.id} className="text-slate-800">
                    <td className="px-2 py-2 font-semibold">{s.assetId}</td>
                    <td className="px-2 py-2">{s.assetName || "-"}</td>
                    <td className="px-2 py-2">{s.date}</td>
                    <td className="px-2 py-2">
                      <Badge label={s.priority} tone={s.priority.toLowerCase() === "high" ? "high" : s.priority.toLowerCase() === "low" ? "low" : "medium"} />
                    </td>
                    <td className="px-2 py-2">{s.notes || "-"}</td>
                    <td className="px-2 py-2 text-xs text-slate-500">{s.createdBy || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}