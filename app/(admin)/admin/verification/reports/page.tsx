"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { FileSpreadsheet, RefreshCw } from "lucide-react";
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

  const exportExcel = () => {
    const data = logs.map((log) => ({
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

      <div className="flex justify-between items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-sm text-slate-500 font-semibold">
          Total Logs: {logs.length}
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
            disabled={logs.length === 0}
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
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            No physical verification logs recorded.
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {logs.map((log) => (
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
