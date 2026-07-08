"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Landmark, FileSpreadsheet, RefreshCw, Eye } from "lucide-react";
import * as XLSX from "xlsx";

type DisposalRecord = {
  id: string;
  assetId: string;
  assetName: string;
  disposalDate: string;
  method: string;
  reason: string;
  approvedBy: string;
  saleValue: number;
  status: string;
  buyer?: string;
  quantity?: number;
};

export default function DisposalHistoryPage() {
  const [history, setHistory] = useState<DisposalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<DisposalRecord | null>(null);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  const fetchHistory = async () => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/disposals`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load disposal history");
      const data = await res.json();
      setHistory(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [backendBase]);

  const disposedLogs = history.filter((h) => {
    const isDisposed = h.status === "approved" || h.status === "disposed";
    if (!isDisposed) return false;

    const q = search.toLowerCase();
    const matchesSearch =
      h.id.toLowerCase().includes(q) ||
      h.assetId.toLowerCase().includes(q) ||
      h.assetName.toLowerCase().includes(q) ||
      (h.buyer && h.buyer.toLowerCase().includes(q)) ||
      (h.approvedBy && h.approvedBy.toLowerCase().includes(q)) ||
      h.reason.toLowerCase().includes(q);

    const matchesMethod = methodFilter === "All" || h.method === methodFilter;

    let matchesDate = true;
    if (h.disposalDate) {
      const timeVal = new Date(h.disposalDate).getTime();
      if (startDate) {
        const startTime = new Date(startDate).getTime();
        if (timeVal < startTime) matchesDate = false;
      }
      if (endDate) {
        const endTime = new Date(endDate).getTime() + 86400000;
        if (timeVal >= endTime) matchesDate = false;
      }
    }

    return matchesSearch && matchesMethod && matchesDate;
  });
  const totalSalvageValue = disposedLogs.reduce((sum, h) => sum + (h.saleValue || 0), 0);

  const exportExcel = () => {
    const data = disposedLogs.map((log) => ({
      "Disposal ID": log.id,
      "Asset ID": log.assetId,
      "Asset Name": log.assetName,
      "Method": log.method,
      "Reason": log.reason,
      "Salvage Value (INR)": log.saleValue,
      "Buyer": log.buyer || "-",
      "Authorized By": log.approvedBy,
      "Disposed Date": log.disposalDate,
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Disposal History");
    XLSX.writeFile(workbook, `Asset_Disposal_History_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Disposal & Salvage Logs"
        subtitle="Access logs of successfully condemned and disposed assets, recovered values, and environmental compliance"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-5 border-l-4 border-l-emerald-500 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Total Disposed Items</p>
              <h3 className="text-3xl font-extrabold text-slate-800 mt-1">
                {disposedLogs.reduce((sum, l) => sum + (l.quantity || 1), 0)}
              </h3>
            </div>
            <Landmark className="h-10 w-10 text-emerald-500 bg-emerald-50 p-2 rounded-full" />
          </div>
        </Card>

        <Card className="p-5 border-l-4 border-l-blue-500 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">Salvage Value Recovered</p>
              <h3 className="text-3xl font-extrabold text-[#00133c] mt-1">
                ₹{totalSalvageValue.toLocaleString()}
              </h3>
            </div>
            <span className="h-10 w-10 text-blue-500 bg-blue-50 p-2 rounded-full flex items-center justify-center font-bold text-lg">₹</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="col-span-1 md:col-span-2">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Search Logs</label>
          <input
            type="text"
            placeholder="Search by Disposal ID, Asset ID, Name, Reason or Buyer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Disposal Method</label>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none bg-white text-slate-700 font-medium"
          >
            <option value="All">All Methods</option>
            <option value="Scrap">Scrap</option>
            <option value="Auction">Auction</option>
            <option value="E-Waste Recycling">E-Waste Recycling</option>
          </select>
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">From</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs focus:ring-2 focus:ring-[#00133c] focus:outline-none text-slate-700 font-medium"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">To</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs focus:ring-2 focus:ring-[#00133c] focus:outline-none text-slate-700 font-medium"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-sm text-slate-500 font-semibold">
          Logs Found: {disposedLogs.length}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setLoading(true); fetchHistory(); }}
            className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border text-slate-500"
            title="Reload List"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={exportExcel}
            disabled={disposedLogs.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export as Excel
          </button>
        </div>
      </div>

      <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm bg-white">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
          </div>
        ) : disposedLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            No completed disposal logs matching selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b">
                <tr>
                  <th className="px-6 py-4">Disposal ID</th>
                  <th className="px-6 py-4">Asset Details</th>
                  <th className="px-6 py-4">Disposal Method</th>
                  <th className="px-6 py-4">Salvage Value</th>
                  <th className="px-6 py-4">Buyer / Dealer</th>
                  <th className="px-6 py-4">Disposal Date</th>
                  <th className="px-6 py-4">Authorized By</th>
                  <th className="px-6 py-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {disposedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">
                      {log.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{log.assetName}</div>
                      <div className="text-xs text-slate-400 font-mono">ID: {log.assetId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        label={log.method}
                        tone="info"
                      />
                    </td>
                    <td className="px-6 py-4 text-emerald-700 font-bold">
                      ₹{(log.saleValue || 0).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {log.buyer || "-"}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {log.disposalDate}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {log.approvedBy}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedRecord(log)}
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition inline-flex items-center"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Eye className="h-5 w-5 text-[#00133c]" />
                Disposal Log Details
              </h3>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-slate-400 hover:text-slate-600 transition text-2xl leading-none"
              >
                &times;
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Disposal ID</p>
                  <p className="text-sm font-semibold text-slate-800 font-mono mt-0.5">{selectedRecord.id}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Disposal Method</p>
                  <div className="mt-1">
                    <Badge
                      label={selectedRecord.method}
                      tone="info"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-bold text-slate-400 uppercase">Asset Name</p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">{selectedRecord.assetName}</p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">Asset ID: {selectedRecord.assetId}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Quantity Disposed</p>
                  <p className="text-sm text-slate-700 font-bold mt-0.5">{selectedRecord.quantity || 1}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Salvage Value</p>
                  <p className="text-sm text-emerald-700 font-bold mt-0.5">₹{(selectedRecord.saleValue || 0).toLocaleString()}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Buyer / Scrap Dealer</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedRecord.buyer || "-"}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Disposed Date</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedRecord.disposalDate}</p>
                </div>
              </div>

              <div className="border-t pt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase">Reason for Disposal & Authorization</p>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
                  {selectedRecord.reason}
                </p>
                <p className="text-xs text-slate-400 mt-2 font-medium">Authorized By: {selectedRecord.approvedBy}</p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t mt-5">
              <button
                onClick={() => setSelectedRecord(null)}
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-bold text-white hover:bg-[#00133c]/90 transition shadow"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
