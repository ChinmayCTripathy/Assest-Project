"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Filter, Info, Download, X } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";

type AuditEntry = { timestamp: string; user: string; action: string; details: string; ip: string; meta?: any };

const IST_OFFSET_MINUTES = 330;

function parseAuditTimestampMs(input: string): number | null {
  if (!input) return null;

  const parsed = Date.parse(input);
  if (!Number.isNaN(parsed)) return parsed;

  const ddmmyyyy = input.match(/^(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}):(\d{2}):(\d{2})$/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy, hh, min, ss] = ddmmyyyy;
    return (
      Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss)) - IST_OFFSET_MINUTES * 60_000
    );
  }

  const ymd = input.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (ymd) {
    const [, yyyy, mm, dd, hh, min, ss] = ymd;
    return (
      Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss)) - IST_OFFSET_MINUTES * 60_000
    );
  }

  return null;
}

function formatIstTimestampForExport(input: string): string {
  const ms = parseAuditTimestampMs(input);
  if (ms === null) return input || "—";

  const date = new Date(ms);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`;
}

function formatIstTimestampForTable(input: string): string {
  const ms = parseAuditTimestampMs(input);
  if (ms === null) return input || "—";

  const date = new Date(ms);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState("");
  const [action, setAction] = useState("");
  const [ip, setIp] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${base}/audit/log`, { headers: { "ngrok-skip-browser-warning": "true" } });
        if (!res.ok) throw new Error("Failed to load audit log");
        const data = await res.json();
        setEntries(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load audit log");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base]);

  const hasActiveFilters = !!(search || user || action || ip || fromDate || toDate);

  const handleClearFilters = () => {
    setSearch("");
    setUser("");
    setAction("");
    setIp("");
    setFromDate("");
    setToDate("");
  };

  const filtered = useMemo(() => {
    // Split search by commas and trim each phrase
    const searchPhrases = search
      .split(",")
      .map((phrase) => phrase.trim().toLowerCase())
      .filter((phrase) => phrase.length > 0);

    const actionList = action
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter((a) => a);

    return entries.filter((entry) => {
      const tsLocal = formatIstTimestampForTable(entry.timestamp).toLowerCase();
      const userLower = entry.user.toLowerCase();
      const actionLower = entry.action.toLowerCase();
      const detailsLower = entry.details.toLowerCase();
      const ipLower = entry.ip.toLowerCase();

      const fullText = `${userLower} ${actionLower} ${detailsLower} ${tsLocal} ${ipLower}`;

      // If there are search phrases, match if ANY phrase is found (OR logic)
      const matchesSearch =
        searchPhrases.length === 0 ||
        searchPhrases.some((phrase) => fullText.includes(phrase));

      const matchesUser = user ? userLower.includes(user.toLowerCase().trim()) : true;

      const matchesAction = actionList.length > 0
        ? actionList.some((act) => actionLower.includes(act))
        : true;

      const matchesIp = ip ? ipLower.includes(ip.toLowerCase().trim()) : true;

      const dateVal = parseAuditTimestampMs(entry.timestamp) ?? NaN;
      const afterFrom = fromDate ? dateVal >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate
        ? dateVal <= new Date(toDate + "T23:59:59").getTime()
        : true;

      return matchesSearch && matchesUser && matchesAction && matchesIp && afterFrom && beforeTo;
    });
  }, [entries, search, user, action, ip, fromDate, toDate]);

  const handleExportAllCSV = () => {
    const headers = ["Timestamp (IST)", "User", "Action", "Details", "IP Address"];
    const rows = filtered.map((e) => [
      formatIstTimestampForExport(e.timestamp),
      e.user,
      e.action,
      e.details,
      e.ip,
    ]);

    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      const escapedRow = row.map((field) => {
        const str = String(field);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      });
      csvContent += escapedRow.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSingleCSV = () => {
    if (!selected) return;

    const headers = ["Timestamp (IST)", "User", "Action", "Details", "IP Address"];
    const row = [
      formatIstTimestampForExport(selected.timestamp),
      selected.user,
      selected.action,
      selected.details,
      selected.ip,
    ];

    let csvContent = headers.join(",") + "\n";
    const escapedRow = row.map((field) => {
      const str = String(field);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    });
    csvContent += escapedRow.join(",") + "\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-entry-${selected.user}-${formatIstTimestampForExport(selected.timestamp).replace(/[/,:\s]/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Log"
        subtitle="Complete activity log for compliance and tracking"
        backHref="/admin/audit-reports/generate-report"
      />

      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-3">
          <div className="flex flex-1 items-center gap-2">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder='Search actions e.g. Stock in, Stock out, Report Generated'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Filter className="h-4 w-4" /> Filters
            </button>

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </button>
            )}

            <button
              onClick={handleExportAllCSV}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 md:grid-cols-2">
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="User"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Action (comma-separated)"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="IP address"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
            />
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <DateInput label="From" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <span className="text-center text-xs font-semibold text-slate-500 sm:w-8">to</span>
              <DateInput label="To" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Activity Log ({filtered.length} entries)</h3>
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-2">Timestamp</th>
                  <th className="px-2 py-2">User</th>
                  <th className="px-2 py-2">Action</th>
                  <th className="px-2 py-2">Details</th>
                  <th className="px-2 py-2">IP Address</th>
                  <th className="px-2 py-2 text-center">Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-2 py-4 text-center text-slate-500">
                      No log entries match your search.
                    </td>
                  </tr>
                )}
                {filtered.map((entry) => {
                  const tsDisplay = formatIstTimestampForTable(entry.timestamp);
                  return (
                    <tr key={entry.timestamp + entry.user} className="text-slate-800 hover:bg-slate-50">
                      <td className="px-2 py-2">{tsDisplay}</td>
                      <td className="px-2 py-2">{entry.user}</td>
                      <td className="px-2 py-2">{entry.action}</td>
                      <td className="px-2 py-2">{entry.details}</td>
                      <td className="px-2 py-2">{entry.ip}</td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => setSelected(entry)}
                          className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          aria-label="View details"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">Activity Detail</p>
                <p className="text-lg font-semibold text-slate-900">{selected.action}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportSingleCSV}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-700">
              <p><span className="font-semibold">Timestamp:</span> {formatIstTimestampForTable(selected.timestamp)}</p>
              <p><span className="font-semibold">User:</span> {selected.user}</p>
              <p><span className="font-semibold">IP:</span> {selected.ip}</p>
              <p className="rounded-lg bg-slate-50 p-3">
                <span className="font-semibold">Details:</span> {selected.details}
              </p>

              {selected.meta && Object.keys(selected.meta).length > 0 && (
                <div className="rounded-lg bg-slate-50 p-3 space-y-2">
                  <p className="font-semibold text-slate-800">Meta</p>
                  <div className="grid gap-2 md:grid-cols-2">
                    {Object.entries(selected.meta)
                      .filter(([, value]) => {
                        if (value === null || value === undefined) return false;
                        if (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0) return false;
                        if (Array.isArray(value) && value.length === 0) return false;
                        return String(value).trim() !== "";
                      })
                      .map(([key, value]) => {
                        let formatted = "";
                        if (Array.isArray(value)) formatted = value.join(", ");
                        else if (typeof value === "object") formatted = JSON.stringify(value, null, 2);
                        else formatted = String(value);

                        if (!formatted) return null;

                        return (
                          <div key={key} className="rounded-lg border border-slate-100 bg-white px-3 py-2">
                            <p className="text-xs font-semibold uppercase text-slate-500">{key}</p>
                            <p className="text-sm text-slate-800 break-words whitespace-pre-wrap">{formatted}</p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}