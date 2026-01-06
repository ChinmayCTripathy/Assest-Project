"use client";

import { useEffect, useState, useMemo } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Download, Search } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";

export default function DisposalHistoryPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const cleanBase = base.replace(/\/+$/g, "");

  const [disposals, setDisposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Fetch disposal history
  useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${base}/inventory/disposals`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });

        if (!res.ok) throw new Error("Failed to load disposal history");

        const data = await res.json();
        // Assuming backend returns { disposals: [...] }
        setDisposals(data.disposals || data || []);
      } catch (err) {
        console.error(err);
        alert("Could not load disposal history. Check backend connection.");
      } finally {
        setLoading(false);
      }
    };

    if (base) loadHistory();
  }, [base]);

  // Client-side filtering
  const filteredDisposals = useMemo(() => {
    return disposals.filter((d) => {
      const searchLower = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !searchLower ||
        d.name?.toLowerCase().includes(searchLower) ||
        d.batch?.toLowerCase().includes(searchLower) ||
        d.reason?.toLowerCase().includes(searchLower) ||
        d.method?.toLowerCase().includes(searchLower) ||
        d.disposedBy?.toLowerCase().includes(searchLower) ||
        d.remarks?.toLowerCase().includes(searchLower);

      const disposalDateTime = new Date(d.disposalDate || d.recordedAt).getTime();
      const afterFrom = fromDate ? disposalDateTime >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate
        ? disposalDateTime <= new Date(toDate + "T23:59:59").getTime()
        : true;

      return matchesSearch && afterFrom && beforeTo;
    });
  }, [disposals, searchQuery, fromDate, toDate]);

  // Export to CSV
  const handleExport = async () => {
    const headers = [
      "Item Name",
      "Batch Number",
      "Quantity Disposed",
      "Original Quantity",
      "Reason",
      "Disposal Method",
      "Disposal Date",
      "Disposed By",
      "Expiry Date",
      "Severity",
      "Remarks",
      "Recorded On",
    ];

    const rows = filteredDisposals.map((d) => [
      d.name,
      d.batch,
      d.quantityDisposed,
      d.originalQuantity,
      d.reason,
      d.method,
      d.disposalDate,
      d.disposedBy,
      d.expiry || "-",
      d.severity || "-",
      d.remarks || "-",
      new Date(d.recordedAt || d.timestamp || Date.now()).toLocaleString(),
    ]);

    try {
      const res = await fetch(`${cleanBase}/export/csv`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify({
          page: "disposal-history",
          headers,
          rows,
        }),
      });

      if (!res.ok) throw new Error("Export failed");
      alert("Disposal history report exported successfully!");
    } catch (err: any) {
      alert(err.message || "Failed to export report");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Disposal History"
        subtitle="All recorded disposals from expiry alerts"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-slate-900">
              Recorded Disposals ({filteredDisposals.length})
            </h3>
            <Badge label="Compliance Log" tone="high" />
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search item, batch, reason, user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2.5 w-full md:w-80 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                Filters {showFilters ? "▲" : "▼"}
              </button>

              <button
                onClick={handleExport}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition"
              >
                <Download className="h-4 w-4" />
                Export Report
              </button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-4 rounded-lg border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2 mb-6">
            <DateInput
              label="Disposal Date From"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <DateInput
              label="Disposal Date Until"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        )}

        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-12 text-slate-500">Loading disposal history...</div>
          ) : filteredDisposals.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              {disposals.length === 0
                ? "No disposals have been recorded yet."
                : "No records match your current filters."}
            </div>
          ) : (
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
                  <th className="px-4 py-3">Recorded On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDisposals.map((d, index) => (
                  <tr key={index} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900">{d.name}</td>
                    <td className="px-4 py-3 text-slate-700">{d.batch}</td>
                    <td className="px-4 py-3 text-center font-medium text-rose-600">
                      {d.quantityDisposed}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600">{d.originalQuantity}</td>
                    <td className="px-4 py-3">
                      <Badge
                        label={d.reason}
                        tone={
                          d.reason === "Expired" || d.reason === "Recalled"
                            ? "critical"
                            : d.reason === "Damaged"
                            ? "high"
                            : "medium"
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{d.method}</td>
                    <td className="px-4 py-3 text-slate-700">{d.disposalDate}</td>
                    <td className="px-4 py-3 text-slate-700">{d.disposedBy}</td>
                    <td className="px-4 py-3 text-slate-700">{d.expiry || "-"}</td>
                    <td className="px-4 py-3">
                      {d.severity && <Badge label={d.severity} tone={d.severity.toLowerCase()} />}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate" title={d.remarks || ""}>
                      {d.remarks || "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(d.recordedAt || d.timestamp || Date.now()).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}