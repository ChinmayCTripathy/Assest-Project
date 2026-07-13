"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Shield, CalendarDays, AlertTriangle, CheckCircle, Eye } from "lucide-react";
import AssetDetailModal from "@/app/components/AssetDetailModal";
import { formatDateDMY } from "@/app/lib/formatters";

type ScheduleEntry = {
  id: string;
  assetId: string;
  assetName: string;
  date: string;
  priority: string;
  notes?: string;
  status?: string;
  createdBy?: string;
  cancelReason?: string;
};

type MaintenanceTask = {
  asset: string;
  id: string;
  task: string;
  date: string;
  priority: string;
  overdueDays?: number;
  reason?: string;
};

export default function PreventiveMaintenancePage() {
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedScheduleEntry, setSelectedScheduleEntry] = useState<ScheduleEntry | null>(null);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const headers = {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        };

        const [schedRes, taskRes] = await Promise.all([
          fetch(`${backendBase}/maintenance/schedule`, { headers }),
          fetch(`${backendBase}/maintenance/tasks`, { headers }),
        ]);

        if (schedRes.ok) {
          const schedData = await schedRes.json();
          setSchedules(Array.isArray(schedData) ? schedData : []);
        }
        if (taskRes.ok) {
          const taskData = await taskRes.json();
          setTasks(Array.isArray(taskData) ? taskData : []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [backendBase]);

  const filteredSchedules = schedules.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.assetName?.toLowerCase().includes(q) ||
      s.assetId?.toLowerCase().includes(q) ||
      s.priority?.toLowerCase().includes(q) ||
      (s.notes && s.notes.toLowerCase().includes(q))
    );
  });

  const filteredTasks = tasks.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.asset?.toLowerCase().includes(q) ||
      t.id?.toLowerCase().includes(q) ||
      t.task?.toLowerCase().includes(q)
    );
  });

  const overdueCount = filteredTasks.filter((t) => t.overdueDays && t.overdueDays > 0).length;
  const scheduledCount = filteredSchedules.length;
  const highPriorityCount = filteredTasks.filter((t) => t.priority === "high").length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Preventive Maintenance"
        subtitle="Scheduled preventive maintenance tasks, upcoming service schedules, and overdue inspections"
      />

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <input
          type="text"
          placeholder="Search by asset name, ID, or priority..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{scheduledCount}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Scheduled Services</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{overdueCount}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Overdue Tasks</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{highPriorityCount}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">High Priority</p>
          </div>
        </Card>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
        </div>
      ) : (
        <>
          {/* Upcoming Maintenance Tasks */}
          <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                Maintenance Tasks ({filteredTasks.length})
              </h3>
            </div>
            {filteredTasks.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white">
                No preventive maintenance tasks found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3">Asset ID</th>
                      <th className="px-5 py-3">Task</th>
                      <th className="px-5 py-3">Due Date</th>
                      <th className="px-5 py-3">Priority</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-center">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredTasks.map((task, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">{task.asset}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-500 text-xs">{task.id}</td>
                        <td className="px-5 py-3 text-slate-600">{task.task}</td>
                        <td className="px-5 py-3 text-slate-600">{formatDateDMY(task.date)}</td>
                        <td className="px-5 py-3">
                          <Badge
                            label={task.priority}
                            tone={task.priority === "high" ? "critical" : task.priority === "medium" ? "warning" : "success"}
                          />
                        </td>
                        <td className="px-5 py-3">
                          {task.overdueDays && task.overdueDays > 0 ? (
                            <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded">
                              Overdue by {task.overdueDays} days
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                              On Schedule
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <button
                            onClick={() => setSelectedAssetId(task.id)}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition"
                            title="View Asset Details"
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

          {/* Scheduled Services */}
          <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                Scheduled Services ({filteredSchedules.length})
              </h3>
            </div>
            {filteredSchedules.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white">
                No scheduled services found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3">Asset ID</th>
                      <th className="px-5 py-3">Service Date</th>
                      <th className="px-5 py-3">Priority</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Notes</th>
                      <th className="px-5 py-3">Created By</th>
                      <th className="px-5 py-3 text-center">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredSchedules.map((sched, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3 font-semibold text-slate-800">{sched.assetName}</td>
                        <td className="px-5 py-3 font-mono text-slate-500 text-xs">{sched.assetId}</td>
                        <td className="px-5 py-3 text-slate-600">{formatDateDMY(sched.date)}</td>
                        <td className="px-5 py-3">
                          <Badge
                            label={sched.priority}
                            tone={sched.priority?.toLowerCase() === "high" ? "critical" : sched.priority?.toLowerCase() === "medium" ? "warning" : "success"}
                          />
                        </td>
                        <td className="px-5 py-3">
                          <Badge
                            label={sched.status || "Pending"}
                            tone={
                              (sched.status || "Pending").toLowerCase() === "completed"
                                ? "success"
                                : (sched.status || "Pending").toLowerCase() === "cancelled"
                                ? "error"
                                : (sched.status || "Pending").toLowerCase() === "delayed"
                                ? "warning"
                                : "info"
                            }
                          />
                          {sched.status?.toLowerCase() === "cancelled" && sched.cancelReason && (
                            <div className="text-[10px] text-rose-600 font-bold mt-1 max-w-[150px] truncate" title={sched.cancelReason}>
                              Reason: {sched.cancelReason}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-slate-500 max-w-xs truncate">{sched.notes || "-"}</td>
                        <td className="px-5 py-3 text-slate-500 text-xs">{sched.createdBy || "-"}</td>
                        <td className="px-5 py-3 text-center">
                          <button
                            onClick={() => {
                              setSelectedAssetId(sched.assetId);
                              setSelectedScheduleEntry(sched);
                            }}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition"
                            title="View Asset Details"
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
        </>
      )}

      {selectedAssetId && (
        <AssetDetailModal
          assetId={selectedAssetId}
          serviceDetails={selectedScheduleEntry}
          onClose={() => {
            setSelectedAssetId(null);
            setSelectedScheduleEntry(null);
          }}
        />
      )}
    </div>
  );
}
