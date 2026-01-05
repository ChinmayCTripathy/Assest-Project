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
  const [searchQuery, setSearchQuery] = useState(""); // ← New search state

  const filtered = useMemo(() => {
  const q = searchQuery.trim().toLowerCase();

  return maintenanceTasks.filter((task) => {
    // Combined search fields
    const matchesSearch = !q
      ? true
      : (
          task.asset.toLowerCase().includes(q) ||
          task.task.toLowerCase().includes(q) ||
          task.priority.toLowerCase().includes(q)
        );

    // Date range filter
    const ts = new Date(task.date).getTime();
    const afterFrom = fromDate ? ts >= new Date(fromDate).getTime() : true;
    const beforeTo = toDate ? ts <= new Date(toDate + "T23:59:59").getTime() : true;

    return matchesSearch && afterFrom && beforeTo;
  });
}, [fromDate, toDate, searchQuery]);


  return (
    <div className="space-y-4">
      <PageHeader
        title="Maintenance Calendar"
        subtitle="Scheduled maintenance and service tasks"
        backHref="/admin/maintenance/amc-list"
      />

      <Card className="p-4 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Upcoming Maintenance Tasks ({filtered.length})
          </h3>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* ← NEW SEARCH BOX */}
            <input
              type="text"
              placeholder="Search by Asset Name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-80 px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            />

            <button
              onClick={() => setShowFilters((v) => !v)}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              Filters {showFilters ? "▲" : "▼"}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
            <DateInput label="From Date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput label="To Date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <p className="text-center text-slate-500 py-8">
              No maintenance tasks found matching your search and filters.
            </p>
          ) : (
            filtered.map((task) => (
              <div
                key={task.asset + task.date}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 hover:bg-slate-100 transition"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{task.asset}</p>
                  <p className="text-xs text-slate-600">{task.task}</p>
                  <p className="text-xs text-slate-500">{task.date}</p>
                </div>
                <Badge
                  label={task.priority}
                  tone={
                    task.priority.toLowerCase() === "high"
                      ? "error"
                      : task.priority.toLowerCase() === "medium"
                      ? "warning"
                      : "low"
                  }
                />
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}