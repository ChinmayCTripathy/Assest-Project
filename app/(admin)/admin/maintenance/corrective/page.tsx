"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Wrench, AlertCircle, Clock, CheckCircle } from "lucide-react";

type IncidentLog = {
  id: string;
  assetId: string;
  assetName: string;
  incidentType: string;
  severity: string;
  description: string;
  reportedBy: string;
  reportedDate: string;
  status: string;
  resolution?: string;
  resolvedDate?: string;
};

export default function CorrectiveMaintenancePage() {
  const [incidents, setIncidents] = useState<IncidentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedIncident, setSelectedIncident] = useState<IncidentLog | null>(null);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/maintenance/incidents`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          setIncidents(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [backendBase]);

  const filteredIncidents = incidents.filter((inc) => {
    const q = search.toLowerCase();
    const matchesSearch =
      inc.assetName?.toLowerCase().includes(q) ||
      inc.assetId?.toLowerCase().includes(q) ||
      inc.incidentType?.toLowerCase().includes(q) ||
      inc.description?.toLowerCase().includes(q) ||
      inc.reportedBy?.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === "All" || inc.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const openCount = incidents.filter((i) => i.status?.toLowerCase() === "open").length;
  const resolvedCount = incidents.filter((i) => i.status?.toLowerCase() === "resolved").length;
  const criticalCount = incidents.filter(
    (i) => i.severity?.toLowerCase() === "critical" || i.severity?.toLowerCase() === "high"
  ).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Corrective Maintenance"
        subtitle="Track breakdown repairs, fault resolution logs, and corrective action history"
      />

      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="Search by asset name, ID, incident type, reporter..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
          />
        </div>
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none bg-white text-slate-700 font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="open">Open</option>
            <option value="in-progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{openCount}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Open Incidents</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{resolvedCount}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Resolved</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{criticalCount}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Critical / High</p>
          </div>
        </Card>
      </div>

      {/* Incidents Table */}
      <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm">
        {loading ? (
          <div className="flex justify-center py-12 bg-white">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="p-12 text-center text-slate-400 bg-white">
            No corrective maintenance incidents found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-5 py-3">Asset ID</th>
                  <th className="px-5 py-3">Incident Type</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Reported By</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredIncidents.map((inc, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3 font-semibold text-slate-800">{inc.assetName}</td>
                    <td className="px-5 py-3 font-mono text-slate-500 text-xs">{inc.assetId}</td>
                    <td className="px-5 py-3 text-slate-600">{inc.incidentType}</td>
                    <td className="px-5 py-3">
                      <Badge
                        label={inc.severity}
                        tone={
                          inc.severity?.toLowerCase() === "critical"
                            ? "critical"
                            : inc.severity?.toLowerCase() === "high"
                            ? "critical"
                            : inc.severity?.toLowerCase() === "medium"
                            ? "warning"
                            : "success"
                        }
                      />
                    </td>
                    <td className="px-5 py-3 text-slate-500">{inc.reportedBy}</td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{inc.reportedDate}</td>
                    <td className="px-5 py-3">
                      <Badge
                        label={inc.status}
                        tone={
                          inc.status?.toLowerCase() === "resolved"
                            ? "success"
                            : inc.status?.toLowerCase() === "open"
                            ? "critical"
                            : "warning"
                        }
                      />
                    </td>
                    <td className="px-5 py-3 text-center">
                      <button
                        onClick={() => setSelectedIncident(inc)}
                        className="text-sm font-semibold text-[#00133c] hover:underline"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Incident Detail Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Wrench className="h-5 w-5 text-[#00133c]" />
                Incident Details
              </h3>
              <button
                onClick={() => setSelectedIncident(null)}
                className="text-slate-400 hover:text-slate-600 transition text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Asset Name</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{selectedIncident.assetName}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Asset ID</p>
                  <p className="text-sm text-slate-600 font-mono mt-0.5">{selectedIncident.assetId}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Incident Type</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedIncident.incidentType}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Severity</p>
                  <div className="mt-1">
                    <Badge
                      label={selectedIncident.severity}
                      tone={
                        selectedIncident.severity?.toLowerCase() === "critical" || selectedIncident.severity?.toLowerCase() === "high"
                          ? "critical"
                          : selectedIncident.severity?.toLowerCase() === "medium"
                          ? "warning"
                          : "success"
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-bold text-slate-400 uppercase">Description</p>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
                  {selectedIncident.description || "No description provided."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Reported By</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedIncident.reportedBy}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Reported Date</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedIncident.reportedDate}</p>
                </div>
              </div>

              {selectedIncident.resolution && (
                <div className="border-t pt-3 bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <p className="text-xs font-bold text-emerald-600 uppercase">Resolution</p>
                  <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{selectedIncident.resolution}</p>
                  {selectedIncident.resolvedDate && (
                    <p className="text-[10px] text-slate-400 mt-1">Resolved on: {selectedIncident.resolvedDate}</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t mt-5">
              <button
                onClick={() => setSelectedIncident(null)}
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-bold text-white hover:bg-[#00133c]/90 transition shadow"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
