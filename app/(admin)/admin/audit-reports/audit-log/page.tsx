"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Filter, Info } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";

type AuditEntry = { timestamp: string; user: string; action: string; details: string; ip: string; meta?: any };

const IST_OFFSET_MINUTES = 330;

function parseAuditTimestampMs(input: string): number | null {
  if (!input) return null;

  const parsed = Date.parse(input);
  if (!Number.isNaN(parsed)) return parsed;

  // "17/12/2025, 17:07:47" (IST display string)
  const ddmmyyyy = input.match(/^(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}):(\d{2}):(\d{2})$/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy, hh, min, ss] = ddmmyyyy;
    return (
      Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss)) - IST_OFFSET_MINUTES * 60_000
    );
  }

  // "2025-11-20 14:35:22" (legacy mock / display string)
  const ymd = input.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (ymd) {
    const [, yyyy, mm, dd, hh, min, ss] = ymd;
    return (
      Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss)) - IST_OFFSET_MINUTES * 60_000
    );
  }

  return null;
}

function formatIstTimestamp(input: string): string {
  const ms = parseAuditTimestampMs(input);
  if (ms === null) return input || "—";
  return new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Kolkata" });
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

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return entries.filter((entry) => {
      const tsLocal = formatIstTimestamp(entry.timestamp);
      const matchesSearch =
        !q ||
        entry.user.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q) ||
        tsLocal.toLowerCase().includes(q) ||
        entry.ip.toLowerCase().includes(q);

      const matchesUser = user ? entry.user.toLowerCase().includes(user.toLowerCase()) : true;
      const matchesAction = action ? entry.action.toLowerCase().includes(action.toLowerCase()) : true;
      const matchesIp = ip ? entry.ip.toLowerCase().includes(ip.toLowerCase()) : true;

      const dateVal = parseAuditTimestampMs(entry.timestamp) ?? NaN;
      const afterFrom = fromDate ? dateVal >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate ? dateVal <= new Date(toDate).getTime() : true;

      return matchesSearch && matchesUser && matchesAction && matchesIp && afterFrom && beforeTo;
    });
  }, [entries, search, user, action, ip, fromDate, toDate]);

  return (
    <div className="space-y-4">
      <PageHeader title="Audit Log" subtitle="Complete activity log for compliance and tracking" backHref="/admin/audit-reports/generate-report" />
      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
          <div className="flex flex-1 items-center gap-2">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Search user, action, asset, time..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Filter className="h-4 w-4" /> Filters
          </button>
        </div>
        {showFilters && (
          <div className="grid gap-2 md:grid-cols-2">
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="User"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Action"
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
              <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <span className="text-center text-xs font-semibold text-slate-500 sm:w-8">to</span>
              <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
        )}
      </Card>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Activity Log ({filtered.length} entries)</h3>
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
                  const tsDisplay = formatIstTimestamp(entry.timestamp);
                  return (
                    <tr key={entry.timestamp + entry.user} className="text-slate-800">
                      <td className="px-2 py-2">{tsDisplay}</td>
                      <td className="px-2 py-2">{entry.user}</td>
                      <td className="px-2 py-2">{entry.action}</td>
                      <td className="px-2 py-2">{entry.details}</td>
                      <td className="px-2 py-2">{entry.ip}</td>
                      <td className="px-2 py-2 text-center">
                        <button
                        onClick={() => setSelected(entry)}
                        className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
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
      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">Activity Detail</p>
                <p className="text-lg font-semibold text-slate-900">{selected.action}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p>
                <span className="font-semibold">Timestamp:</span>{" "}
                {formatIstTimestamp(selected.timestamp)}
              </p>
              <p>
                <span className="font-semibold">User:</span> {selected.user}
              </p>
              <p>
                <span className="font-semibold">IP:</span> {selected.ip}
              </p>
              <p className="rounded-lg bg-slate-50 p-3">
                <span className="font-semibold">Details:</span> {selected.details}
              </p>
              {selected.meta && Object.keys(selected.meta || {}).length > 0 && (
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
                        let formatted: string;
                        if (Array.isArray(value)) {
                          formatted = value.join(", ");
                        } else if (typeof value === "object") {
                          formatted = Object.keys(value).length ? JSON.stringify(value) : "";
                        } else {
                          formatted = String(value);
                        }
                        if (!formatted) return null;
                        return (
                          <div key={key} className="rounded-lg border border-slate-100 bg-white px-3 py-2">
                            <p className="text-xs font-semibold uppercase text-slate-500">{key}</p>
                            <p className="text-sm text-slate-800 break-words">{formatted}</p>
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
