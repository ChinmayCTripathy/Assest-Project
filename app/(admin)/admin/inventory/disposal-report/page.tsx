"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Download } from "lucide-react";

export default function DisposalReportPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [disposals, setDisposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDisposals = async () => {
      try {
        const cleanBase = base.replace(/\/+$/g, "");
        const res = await fetch(`${cleanBase}/inventory/disposal-report`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText || "Failed to fetch disposal report");
        }

        const data = await res.json();

        const records = Array.isArray(data)
          ? data
          : data.reports || data.data || data.items || [];

        // Sort newest first
        records.sort((a: any, b: any) =>
          new Date(b.disposalDate).getTime() - new Date(a.disposalDate).getTime()
        );

        setDisposals(records);
      } catch (err: any) {
        console.error(err);
        alert("Could not load disposal report: " + err.message);
      } finally {
        setLoading(false);
      }
    };

    if (base) fetchDisposals();
  }, [base]);

  // Helper for consistent CSV date formatting (DD-MM-YYYY)
  const formatCsvDate = (value: string) => {
    if (!value) return "";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value; // Return original if invalid
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const handleExportCSV = () => {
    const headers = [
      "Item Name",
      "Batch",
      "Quantity Disposed",
      "Original Quantity",
      "Reason",
      "Method",
      "Disposal Date",
      "Disposed By",
      "Expiry Date",
      "Severity",
      "Remarks",
    ];

    const rows = disposals.map((d) => [
      d.name || "",
      d.batch || "",
      d.quantityDisposed || 0,
      d.originalQuantity || "",
      d.reason || "",
      d.method || "",
      formatCsvDate(d.disposalDate),
      d.disposedBy || "",
      formatCsvDate(d.expiry),
      d.severity || "",
      d.remarks || "",
    ]);

    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      csvContent += row
        .map((field) => `"${String(field).replace(/"/g, '""')}"`)
        .join(",") + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `disposal-report-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Disposal Report"
        subtitle="Complete record of all disposed inventory items"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="p-4">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-slate-900">
            Disposal Records ({disposals.length})
          </h3>

          <button
            onClick={handleExportCSV}
            disabled={disposals.length === 0}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500">
            Loading disposal records...
          </div>
        ) : disposals.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No disposal records found yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-600 font-medium">
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3 text-center">Qty Disposed</th>
                  <th className="px-4 py-3 text-center">Original Qty</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Disposal Date</th>
                  <th className="px-4 py-3">Disposed By</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {disposals.map((record, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {record.name}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{record.batch}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-900">
                      {record.quantityDisposed}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">
                      {record.originalQuantity}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{record.reason}</td>
                    <td className="px-4 py-3 text-slate-700">{record.method}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {record.disposalDate}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {record.disposedBy}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{record.expiry}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${record.severity?.toLowerCase() === "critical"
                          ? "bg-rose-100 text-rose-700"
                          : record.severity?.toLowerCase() === "high"
                            ? "bg-amber-100 text-amber-700"
                            : record.severity?.toLowerCase() === "medium"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                      >
                        {record.severity || "Low"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 italic">
                      {record.remarks || "-"}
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