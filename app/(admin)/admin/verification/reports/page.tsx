"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { FileSpreadsheet, RefreshCw, Eye } from "lucide-react";
import * as XLSX from "xlsx";

type VerificationLog = {
  id: string;
  assetId: string;
  assetName: string;
  verificationStatus: "Verified" | "Discrepancy" | "Missing";
  verifiedBy: string;
  verifiedAt: string;
  remarks?: string;
};

export default function VerificationReportsPage() {
  const [logs, setLogs] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedLog, setSelectedLog] = useState<VerificationLog | null>(null);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  const fetchLogs = async () => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/verifications`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load audit verification logs");
      const data = await res.json();
      setLogs(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [backendBase]);

  const filteredLogs = logs.filter((log) => {
    const q = search.toLowerCase();
    const matchesSearch =
      log.id.toLowerCase().includes(q) ||
      log.assetName.toLowerCase().includes(q) ||
      log.assetId.toLowerCase().includes(q) ||
      log.verifiedBy.toLowerCase().includes(q);

    const matchesStatus = statusFilter === "All" || log.verificationStatus === statusFilter;

    let matchesDate = true;
    if (startDate) {
      const logTime = new Date(log.verifiedAt).getTime();
      const startTime = new Date(startDate).getTime();
      if (logTime < startTime) matchesDate = false;
    }
    if (endDate) {
      const logTime = new Date(log.verifiedAt).getTime();
      const endTime = new Date(endDate).getTime() + 86400000;
      if (logTime >= endTime) matchesDate = false;
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  const exportExcel = () => {
    const data = filteredLogs.map((log) => ({
      "Log ID": log.id,
      "Asset ID": log.assetId,
      "Asset Name": log.assetName,
      "Audit Status": log.verificationStatus,
      "Audited By": log.verifiedBy,
      "Audited At": new Date(log.verifiedAt).toLocaleString(),
      "Remarks / Findings": log.remarks || "-",
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Verification Logs");
    XLSX.writeFile(workbook, `Physical_Verification_Audit_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Audit Verification Reports"
        subtitle="Access structural audit logs, inspector details, and download spreadsheet summaries"
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="col-span-1 md:col-span-2">
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Search Logs</label>
          <input
            type="text"
            placeholder="Search by Audit ID, Asset Name, ID or Auditor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none bg-white text-slate-700 font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Discrepancy">Discrepancy</option>
            <option value="Missing">Missing</option>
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

      <div className="flex justify-between items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-sm text-slate-500 font-semibold">
          Total Logs: {filteredLogs.length}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setLoading(true); fetchLogs(); }}
            className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border text-slate-500"
            title="Reload Logs"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={exportExcel}
            disabled={filteredLogs.length === 0}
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
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            No physical verification logs matching selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b">
                <tr>
                  <th className="px-6 py-4">Audit ID</th>
                  <th className="px-6 py-4">Asset Name</th>
                  <th className="px-6 py-4">Auditor</th>
                  <th className="px-6 py-4">Audit Date</th>
                  <th className="px-6 py-4">Observations / Findings</th>
                  <th className="px-6 py-4">Result Status</th>
                  <th className="px-6 py-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">
                      {log.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{log.assetName}</div>
                      <div className="text-xs text-slate-400 font-mono">ID: {log.assetId}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {log.verifiedBy}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(log.verifiedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-slate-500 max-w-xs truncate" title={log.remarks}>
                      {log.remarks || "-"}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        label={log.verificationStatus}
                        tone={
                          log.verificationStatus === "Verified"
                            ? "success"
                            : log.verificationStatus === "Missing"
                            ? "critical"
                            : "warning"
                        }
                      />
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="p-1 rounded bg-[#00133c]/5 hover:bg-[#00133c]/10 text-[#00133c] transition inline-flex items-center"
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

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Eye className="h-5 w-5 text-[#00133c]" />
                Audit Log Details
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-slate-600 transition text-2xl leading-none"
              >
                &times;
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Audit ID</p>
                  <p className="text-sm font-semibold text-slate-800 font-mono mt-0.5">{selectedLog.id}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Status</p>
                  <div className="mt-1">
                    <Badge
                      label={selectedLog.verificationStatus}
                      tone={
                        selectedLog.verificationStatus === "Verified"
                          ? "success"
                          : selectedLog.verificationStatus === "Missing"
                          ? "critical"
                          : "warning"
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-bold text-slate-400 uppercase">Asset Name</p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">{selectedLog.assetName}</p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">Asset ID: {selectedLog.assetId}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Audited By</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedLog.verifiedBy}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Audited At</p>
                  <p className="text-sm text-slate-700 mt-0.5">
                    {new Date(selectedLog.verifiedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="border-t pt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase">Remarks / Observations</p>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
                  {selectedLog.remarks || "No remarks provided."}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t mt-5">
              <button
                onClick={() => setSelectedLog(null)}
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
