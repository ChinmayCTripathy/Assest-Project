"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Filter } from "lucide-react";

type AuditEntry = { timestamp: string; user: string; action: string; details: string; ip: string };

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const url = new URL(`${base}/audit/log`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        const res = await fetch(url.toString(), {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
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
  }, [base, search]);

  const filtered = useMemo(() => entries, [entries]);

  return (
    <div className="space-y-4">
      <PageHeader title="Audit Log" subtitle="Complete activity log for compliance and tracking" backHref="/admin/audit-reports/generate-report" />
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Search logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Filter className="h-4 w-4" /> Filters
          </button>
        </div>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-4 text-center text-slate-500">
                      No log entries match your search.
                    </td>
                  </tr>
                )}
                {filtered.map((entry) => (
                  <tr key={entry.timestamp} className="text-slate-800">
                    <td className="px-2 py-2">{entry.timestamp}</td>
                    <td className="px-2 py-2">{entry.user}</td>
                    <td className="px-2 py-2">{entry.action}</td>
                    <td className="px-2 py-2">{entry.details}</td>
                    <td className="px-2 py-2">{entry.ip}</td>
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
