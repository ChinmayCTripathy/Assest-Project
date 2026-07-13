"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Building2, Phone, Calendar, Eye, CheckCircle, Clock } from "lucide-react";
import AssetDetailModal from "@/app/components/AssetDetailModal";
import { formatDateDMY } from "@/app/lib/formatters";

type AmcEntry = {
  assetId: string;
  asset: string;
  vendor: string;
  contact: string;
  start: string;
  end: string;
  status: string;
  daysLeft?: number;
};

type ScheduleEntry = {
  id: string;
  assetId: string;
  assetName: string;
  date: string;
  priority: string;
  notes?: string;
  status?: string;
  createdBy?: string;
  createdAt?: string;
  cancelReason?: string;
};

type VendorGroup = {
  name: string;
  contact: string;
  assets: {
    assetId: string;
    assetName: string;
    contractStart: string;
    contractEnd: string;
    status: string;
    daysLeft?: number;
  }[];
};

export default function VendorHistoryPage() {
  const [amcData, setAmcData] = useState<AmcEntry[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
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

        const [amcRes, schedRes] = await Promise.all([
          fetch(`${backendBase}/maintenance/amc`, { headers }),
          fetch(`${backendBase}/maintenance/schedule`, { headers }),
        ]);

        if (amcRes.ok) {
          const data = await amcRes.json();
          setAmcData(Array.isArray(data) ? data : []);
        }
        if (schedRes.ok) {
          const data = await schedRes.json();
          setSchedules(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [backendBase]);

  // Group AMC entries by vendor
  const vendorMap: Record<string, VendorGroup> = {};
  amcData.forEach((entry) => {
    const vendorKey = (entry.vendor || "Unknown Vendor").toLowerCase().trim();
    if (!vendorMap[vendorKey]) {
      vendorMap[vendorKey] = {
        name: entry.vendor || "Unknown Vendor",
        contact: entry.contact || "-",
        assets: [],
      };
    }
    vendorMap[vendorKey].assets.push({
      assetId: entry.assetId,
      assetName: entry.asset,
      contractStart: entry.start,
      contractEnd: entry.end,
      status: entry.status,
      daysLeft: entry.daysLeft,
    });
  });

  const vendorsList = Object.values(vendorMap).filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.assets.some((a) => a.assetName.toLowerCase().includes(search.toLowerCase()))
  );

  // Separate completed vs upcoming/pending schedule entries
  const completedServices = schedules.filter(
    (s) => s.status?.toLowerCase() === "completed" || s.status?.toLowerCase() === "done"
  );
  const pendingServices = schedules.filter(
    (s) => s.status?.toLowerCase() !== "completed" && s.status?.toLowerCase() !== "done"
  );

  const totalVendors = vendorsList.length;
  const totalContracts = vendorsList.reduce((sum, v) => sum + v.assets.length, 0);
  const activeContracts = amcData.filter(
    (a) => a.status?.toLowerCase().includes("active")
  ).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Vendor Service History"
        subtitle="Track vendor relationships, service contract history, and AMC coverage across all maintenance partners"
      />

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <input
          type="text"
          placeholder="Search by vendor name or asset name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{totalVendors}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Service Vendors</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{totalContracts}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Total Contracts</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{activeContracts}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Active Contracts</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{completedServices.length}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Completed Services</p>
          </div>
        </Card>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
        </div>
      ) : (
        <>
          {/* Vendor Contracts */}
          {vendorsList.length === 0 ? (
            <Card className="p-12 text-center text-slate-400">
              No vendor service history found.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {vendorsList.map((vendor, i) => (
                <Card key={i} className="p-5 border border-slate-200 hover:shadow-md transition">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
                    <div className="h-10 w-10 rounded-full bg-violet-50 text-violet-700 flex items-center justify-center">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-md font-bold text-slate-800">{vendor.name}</h4>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <Phone className="h-3 w-3" />
                        <span>{vendor.contact}</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded">
                      {vendor.assets.length} contract{vendor.assets.length > 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Service Contracts
                    </p>
                    <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                      {vendor.assets.map((asset, idx) => (
                        <div key={idx} className="py-2.5 flex justify-between items-start gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <div className="text-sm font-semibold text-slate-800">{asset.assetName}</div>
                              <button
                                onClick={() => setSelectedAssetId(asset.assetId)}
                                className="p-1 rounded-md text-slate-400 hover:text-violet-700 hover:bg-slate-100 transition shrink-0"
                                title="View Asset Details"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="text-xs text-slate-400 font-mono">ID: {asset.assetId}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {formatDateDMY(asset.contractStart)} → {formatDateDMY(asset.contractEnd)}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <Badge
                              label={asset.status}
                              tone={
                                asset.status?.toLowerCase().includes("expired")
                                  ? "critical"
                                  : asset.status?.toLowerCase().includes("expiring")
                                  ? "warning"
                                  : "success"
                              }
                            />
                            {asset.daysLeft !== undefined && (
                              <div className="text-[10px] text-slate-400 mt-1">
                                {asset.daysLeft > 0 ? `${asset.daysLeft} days left` : "Expired"}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Service History - Completed Scheduled Services */}
          <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
                Completed Scheduled Services ({completedServices.length})
              </h3>
            </div>
            {completedServices.length === 0 ? (
              <div className="p-10 text-center text-slate-400 bg-white">
                No completed service records found. Scheduled services marked as completed will appear here.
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
                      <th className="px-5 py-3">Notes</th>
                      <th className="px-5 py-3">Completed By</th>
                      <th className="px-5 py-3 text-center">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {completedServices.map((sched, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3 font-semibold text-slate-800">{sched.assetName}</td>
                        <td className="px-5 py-3 font-mono text-slate-500 text-xs">{sched.assetId}</td>
                        <td className="px-5 py-3 text-slate-600">{sched.date}</td>
                        <td className="px-5 py-3">
                          <Badge
                            label={sched.priority}
                            tone={sched.priority?.toLowerCase() === "high" ? "critical" : sched.priority?.toLowerCase() === "medium" ? "warning" : "success"}
                          />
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

          {/* Pending/Upcoming Scheduled Services */}
          <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" />
                Pending / Upcoming Scheduled Services ({pendingServices.length})
              </h3>
            </div>
            {pendingServices.length === 0 ? (
              <div className="p-10 text-center text-slate-400 bg-white">
                No pending scheduled services.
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
                      <th className="px-5 py-3">Scheduled By</th>
                      <th className="px-5 py-3 text-center">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {pendingServices.map((sched, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3 font-semibold text-slate-800">{sched.assetName}</td>
                        <td className="px-5 py-3 font-mono text-slate-500 text-xs">{sched.assetId}</td>
                        <td className="px-5 py-3 text-slate-600">{sched.date}</td>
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
