"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { amcList } from "@/lib/mockData/maintenance";

type ScheduleEntry = {
  id: string;
  assetId: string;
  date: string;
  priority: string;
  notes: string;
  createdBy?: string;
};

export default function AmcListPage() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${base}/maintenance/schedule`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!res.ok) throw new Error("Failed to load schedule");
        const data = await res.json();
        setSchedule(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load schedule");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base]);

  const summary = [
    { label: "Total AMCs", value: amcList.length },
    { label: "Active Contracts", value: amcList.filter((a) => a.status.includes("active")).length },
    { label: "Expiring Soon", value: amcList.filter((a) => a.status.includes("expiring")).length },
    { label: "Expired", value: amcList.filter((a) => a.status.includes("expired")).length },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="AMC List" subtitle="Annual Maintenance Contracts overview" backHref="/admin/dashboard" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">AMC Contracts ({amcList.length})</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2">Vendor</th>
                <th className="px-2 py-2">Start Date</th>
                <th className="px-2 py-2">End Date</th>
                <th className="px-2 py-2">Days Left</th>
                <th className="px-2 py-2">Annual Cost</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {amcList.map((amc) => (
                <tr key={amc.asset} className="text-slate-800">
                  <td className="px-2 py-2">{amc.asset}</td>
                  <td className="px-2 py-2">{amc.vendor}</td>
                  <td className="px-2 py-2">{amc.start}</td>
                  <td className="px-2 py-2">{amc.end}</td>
                  <td className="px-2 py-2">{amc.daysLeft}</td>
                  <td className="px-2 py-2">{amc.cost}</td>
                  <td className="px-2 py-2">
                    <Badge label={amc.status} tone={amc.status.includes("expired") ? "critical" : amc.status.includes("expiring") ? "high" : "low"} />
                  </td>
                  <td className="px-2 py-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                      {amc.status === "expired" ? "Renew" : "View Details"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Scheduled Services</h3>
          <a className="text-sm font-semibold text-[#00133c]" href="/admin/maintenance/schedule-service">
            + Schedule Service
          </a>
        </div>
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
        {loading ? (
          <p className="mt-2 text-sm text-slate-500">Loading...</p>
        ) : schedule.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No scheduled services yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-2">Asset ID</th>
                  <th className="px-2 py-2">Date</th>
                  <th className="px-2 py-2">Priority</th>
                  <th className="px-2 py-2">Notes</th>
                  <th className="px-2 py-2">Created By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedule.map((s) => (
                  <tr key={s.id} className="text-slate-800">
                    <td className="px-2 py-2 font-semibold">{s.assetId}</td>
                    <td className="px-2 py-2">{s.date}</td>
                    <td className="px-2 py-2">
                      <Badge label={s.priority} tone={s.priority.toLowerCase() === "high" ? "high" : s.priority.toLowerCase() === "low" ? "low" : "medium"} />
                    </td>
                    <td className="px-2 py-2">{s.notes || "-"}</td>
                    <td className="px-2 py-2 text-xs text-slate-500">{s.createdBy || ""}</td>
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
