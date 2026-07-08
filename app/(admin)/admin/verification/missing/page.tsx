"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { ShieldAlert, RefreshCw, Eye } from "lucide-react";
import { Badge } from "@/app/components/Badge";

type SimpleAsset = {
  id: string;
  name: string;
  category: string;
  type: string;
  location: string;
  status: string;
  quantity: number;
};

export default function MissingAssetsPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  const fetchMissing = async () => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/assets/admin-list`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load assets list");
      const data = await res.json();
      setAssets(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMissing();
  }, [backendBase]);

  const missingAssets = assets.filter((a) => {
    const isAlert = a.status === "Missing" || a.status === "Under Investigation";
    if (!isAlert) return false;

    const q = search.toLowerCase();
    const matchesSearch =
      a.id.toLowerCase().includes(q) ||
      a.name.toLowerCase().includes(q) ||
      a.type.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      (a.location && a.location.toLowerCase().includes(q));

    const matchesStatus = statusFilter === "All" || a.status === statusFilter;

    let matchesDate = true;
    const dateStr = (a as any).purchase_date || (a as any).createdAt;
    if (dateStr) {
      const timeVal = new Date(dateStr).getTime();
      if (startDate) {
        const startTime = new Date(startDate).getTime();
        if (timeVal < startTime) matchesDate = false;
      }
      if (endDate) {
        const endTime = new Date(endDate).getTime() + 86400000;
        if (timeVal >= endTime) matchesDate = false;
      }
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Discrepant & Missing Assets"
        subtitle="Track search processes and follow up on structural audit discrepancy tags"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-5 border-l-4 border-l-rose-500 bg-white shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Missing Assets</p>
              <h3 className="text-3xl font-extrabold text-rose-600 mt-1">
                {missingAssets.filter(a => a.status === "Missing").length}
              </h3>
            </div>
            <ShieldAlert className="h-10 w-10 text-rose-500 bg-rose-50 p-2 rounded-full" />
          </div>
        </Card>

        <Card className="p-5 border-l-4 border-l-amber-500 bg-white shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Under Investigation</p>
              <h3 className="text-3xl font-extrabold text-amber-600 mt-1">
                {missingAssets.filter(a => a.status === "Under Investigation").length}
              </h3>
            </div>
            <ShieldAlert className="h-10 w-10 text-amber-500 bg-amber-50 p-2 rounded-full" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="col-span-1 md:col-span-2">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Search Alerts</label>
          <input
            type="text"
            placeholder="Search by Asset ID, Name, Category or Expected Location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Status Alert</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none bg-white text-slate-700 font-medium"
          >
            <option value="All">All Alerts</option>
            <option value="Missing">Missing</option>
            <option value="Under Investigation">Under Investigation</option>
          </select>
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs focus:ring-2 focus:ring-[#00133c] focus:outline-none text-slate-700 font-medium"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs focus:ring-2 focus:ring-[#00133c] focus:outline-none text-slate-700 font-medium"
            />
          </div>
        </div>
      </div>

      <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm bg-white">
        <h4 className="text-md font-bold text-slate-800 p-5 border-b flex items-center justify-between">
          <span>Active Registry Alerts ({missingAssets.length})</span>
          <button
            onClick={() => { setLoading(true); fetchMissing(); }}
            className="p-1 text-slate-400 hover:text-[#00133c]"
            title="Reload List"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </h4>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
          </div>
        ) : missingAssets.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            No discrepant or missing asset alerts matching selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b">
                <tr>
                  <th className="px-6 py-4">Asset ID</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Type / Category</th>
                  <th className="px-6 py-4">Expected Location</th>
                  <th className="px-6 py-4">Total Qty</th>
                  <th className="px-6 py-4">Status Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {missingAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">
                      {asset.id}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      {asset.name}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {asset.type} — {asset.category}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {asset.location || "General Storage"}
                    </td>
                    <td className="px-6 py-4 text-slate-700 font-bold">
                      {asset.quantity}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        label={asset.status}
                        tone={asset.status === "Missing" ? "critical" : "warning"}
                      />
                    </td>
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
