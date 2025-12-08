"use client";

import { useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { maintenanceTasks } from "@/lib/mockData/maintenance";
import { DateInput } from "@/app/components/DateInput";

export default function MaintenanceCalendarPage() {
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const filtered = useMemo(() => {
    return maintenanceTasks.filter((task) => {
      const ts = new Date(task.date).getTime();
      const afterFrom = fromDate ? ts >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate ? ts <= new Date(toDate).getTime() : true;
      return afterFrom && beforeTo;
    });
  }, [fromDate, toDate]);

  return (
    <div className="space-y-4">
      <PageHeader title="Maintenance Calendar" subtitle="Scheduled maintenance and service tasks" backHref="/admin/maintenance/amc-list" />
      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Upcoming Maintenance Tasks</h3>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Filters
          </button>
        </div>
        {showFilters && (
          <div className="grid gap-2 md:grid-cols-2">
            <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
        <div className="space-y-3">
          {filtered.map((task) => (
            <div key={task.asset + task.date} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{task.asset}</p>
                <p className="text-xs text-slate-600">{task.task}</p>
                <p className="text-xs text-slate-500">{task.date}</p>
              </div>
              <Badge label={task.priority} tone={task.priority === "high" ? "critical" : "high"} />
            </div>
          ))}
          {filtered.length === 0 && <p className="text-sm text-slate-500">No tasks match the selected dates.</p>}
        </div>
      </Card>
    </div>
  );
}
