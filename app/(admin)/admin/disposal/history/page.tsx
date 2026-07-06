"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Landmark, FileSpreadsheet, RefreshCw } from "lucide-react";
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

  const disposedLogs = history.filter(h => h.status === "approved" || h.status === "disposed");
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
            No completed disposal logs registered in the archive.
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
