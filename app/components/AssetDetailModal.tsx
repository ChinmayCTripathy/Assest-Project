"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Shield,
  ShieldCheck,
  ShieldAlert,
  User,
  Building2,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  Phone,
  FileText,
  Briefcase
} from "lucide-react";
import { Badge } from "./Badge";

import { formatDateDMY } from "@/app/lib/formatters";

interface AssetDetailModalProps {
  assetId: string;
  onClose: () => void;
  serviceDetails?: {
    id: string;
    assetId: string;
    assetName?: string;
    date: string;
    priority: string;
    notes?: string;
    status?: string;
    createdBy?: string;
    cancelReason?: string;
  } | null;
}

export default function AssetDetailModal({ assetId, onClose, serviceDetails }: AssetDetailModalProps) {
  const [asset, setAsset] = useState<any>(null);
  const [amc, setAmc] = useState<any>(null);
  const [activeDomain, setActiveDomain] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"service" | "general" | "amc" | "allocations">(
    serviceDetails ? "service" : "general"
  );

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const headers = {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        };

        // Fetch asset, amc, and active domain context
        const [assetRes, amcRes, domainRes] = await Promise.all([
          fetch(`${backendBase}/assets/${encodeURIComponent(assetId)}`, { headers }),
          fetch(`${backendBase}/maintenance/amc/${encodeURIComponent(assetId)}`, { headers }),
          fetch(`${backendBase}/settings/dataset-context`, { headers })
        ]);

        if (!assetRes.ok) {
          throw new Error("Failed to load asset details");
        }

        const assetData = await assetRes.json();
        setAsset(assetData);

        if (amcRes.ok) {
          const amcData = await amcRes.json();
          setAmc(amcData);
        }

        if (domainRes.ok) {
          const domainData = await domainRes.json();
          if (domainData && domainData.domain) {
            setActiveDomain(domainData.domain);
          }
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || "An error occurred while fetching details.");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [assetId, backendBase]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
        <div className="w-full max-w-2xl bg-white rounded-2xl p-8 shadow-2xl border border-slate-100 flex flex-col items-center justify-center min-h-[350px]">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100 mb-4"></div>
          <p className="text-sm font-semibold text-slate-500">Loading asset intelligence record...</p>
        </div>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
        <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 mb-4">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">Error Loading Details</h3>
          <p className="text-sm text-slate-500 mb-6">{error || "Asset record could not be found."}</p>
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-[#00133c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#00133c]/90 transition"
          >
            Close Window
          </button>
        </div>
      </div>
    );
  }

  // Filter allocations
  const allocations = asset.allocations || [];
  const empAllocations = allocations.filter((a: any) => a.type === "employee");
  const deptAllocations = allocations.filter((a: any) => a.type === "department");
  const locAllocations = allocations.filter((a: any) => a.type === "location");

  const amcStatus = amc?.status || (asset.amc_expiry_date ? "active" : "N/A");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="w-full max-w-2xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300 flex flex-col max-h-[90vh]">
        {/* Header banner */}
        <div className="bg-[#00133c] px-6 py-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center text-blue-200">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">{asset.name}</h3>
              <p className="text-xs text-blue-200 font-mono mt-0.5">Asset ID: {asset.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white transition p-1.5 hover:bg-white/10 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-100 bg-slate-50 px-6 pt-2 shrink-0 gap-4">
          {serviceDetails && (
            <button
              onClick={() => setActiveTab("service")}
              className={`pb-2.5 text-xs font-bold transition border-b-2 uppercase tracking-wider ${
                activeTab === "service"
                  ? "border-[#00133c] text-[#00133c]"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              Service Details
            </button>
          )}
          <button
            onClick={() => setActiveTab("general")}
            className={`pb-2.5 text-xs font-bold transition border-b-2 uppercase tracking-wider ${
              activeTab === "general"
                ? "border-[#00133c] text-[#00133c]"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            General Info
          </button>
          <button
            onClick={() => setActiveTab("amc")}
            className={`pb-2.5 text-xs font-bold transition border-b-2 uppercase tracking-wider ${
              activeTab === "amc"
                ? "border-[#00133c] text-[#00133c]"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Warranty & AMC
          </button>
          <button
            onClick={() => setActiveTab("allocations")}
            className={`pb-2.5 text-xs font-bold transition border-b-2 uppercase tracking-wider ${
              activeTab === "allocations"
                ? "border-[#00133c] text-[#00133c]"
                : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            Allocations ({allocations.length})
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === "service" && serviceDetails && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service ID</label>
                    <p className="text-sm font-semibold text-slate-700 mt-0.5 font-mono">{serviceDetails.id}</p>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Date</label>
                    <p className="text-sm font-semibold text-slate-700 mt-0.5">{formatDateDMY(serviceDetails.date)}</p>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority</label>
                    <div className="mt-1">
                      <Badge
                        label={serviceDetails.priority}
                        tone={serviceDetails.priority?.toLowerCase() === "high" ? "critical" : serviceDetails.priority?.toLowerCase() === "medium" ? "warning" : "success"}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</label>
                    <div className="mt-1">
                      <Badge
                        label={serviceDetails.status || "Pending"}
                        tone={
                          (serviceDetails.status || "Pending").toLowerCase() === "completed"
                            ? "success"
                            : (serviceDetails.status || "Pending").toLowerCase() === "cancelled"
                            ? "critical"
                            : (serviceDetails.status || "Pending").toLowerCase() === "delayed"
                            ? "warning"
                            : "info"
                        }
                      />
                    </div>
                  </div>
                  
                  {serviceDetails.status?.toLowerCase() === "delayed" && (() => {
                    const schedDate = new Date(serviceDetails.date);
                    const now = new Date();
                    const delayMs = now.getTime() - schedDate.getTime();
                    const delayDays = Math.max(0, Math.ceil(delayMs / (1000 * 60 * 60 * 24)));
                    return (
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Days Delayed</label>
                        <p className="text-sm font-bold text-rose-600 mt-0.5">{delayDays} day{delayDays !== 1 ? 's' : ''} overdue</p>
                      </div>
                    );
                  })()}

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Scheduled By</label>
                    <p className="text-sm font-semibold text-slate-700 mt-0.5">{serviceDetails.createdBy || "-"}</p>
                  </div>
                </div>
              </div>

              {serviceDetails.status?.toLowerCase() === "cancelled" && serviceDetails.cancelReason && (
                <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl">
                  <label className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">Cancellation Reason</label>
                  <p className="text-sm font-semibold text-rose-700 mt-1">{serviceDetails.cancelReason}</p>
                </div>
              )}

              <div className="p-4 border border-slate-100 rounded-xl">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Notes / Remarks</label>
                <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{serviceDetails.notes || "No service notes provided."}</p>
              </div>
            </div>
          )}

          {activeTab === "general" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5">{asset.category || "N/A"}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Model/Type</label>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5">{asset.type || "N/A"}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Criticality</label>
                  <div className="mt-1">
                    <Badge
                      label={asset.criticality || "Normal"}
                      tone={
                        asset.criticality?.toLowerCase() === "high"
                          ? "critical"
                          : asset.criticality?.toLowerCase() === "medium"
                          ? "warning"
                          : "success"
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purchase Price</label>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                    {asset.value || "N/A"}
                  </p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Quantity</label>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5">{asset.quantity || 1}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</label>
                  <div className="mt-1">
                    <Badge
                      label={asset.status || "Active"}
                      tone={
                        asset.status?.toLowerCase() === "active" || asset.status?.toLowerCase() === "in use"
                          ? "success"
                          : asset.status?.toLowerCase().includes("maintenance")
                          ? "warning"
                          : "critical"
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Geographic Scope */}
              <div className="col-span-1 md:col-span-2 border-t pt-4 grid grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {activeDomain === "corporate" ? "Branch / HQ Area" : "District"}
                  </label>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">{asset.district || "N/A"}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {activeDomain === "corporate" ? "Branch / HQ City" : "Block"}
                  </label>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">{asset.block || "N/A"}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Base Location</label>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">{asset.location || "N/A"}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "amc" && (
            <div className="space-y-6">
              {/* AMC Summary Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-indigo-500" />
                      AMC Contract
                    </h4>
                    <p className="text-lg font-bold text-slate-800 mt-2">{amc?.vendor || "No Active AMC Contract"}</p>
                    {amc?.contact && (
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {amc.contact}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <Badge
                      label={amcStatus}
                      tone={
                        amcStatus === "active"
                          ? "success"
                          : amcStatus === "expiring soon"
                          ? "warning"
                          : "critical"
                      }
                    />
                    {amc?.daysLeft && <span className="text-xs text-slate-400 font-medium">({amc.daysLeft})</span>}
                  </div>
                </div>

                <div className="border border-slate-100 p-4 rounded-xl space-y-3.5">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Date</label>
                      <p className="text-xs font-semibold text-slate-700">{amc?.start || asset.purchase_date || "-"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AMC Expiry</label>
                      <p className="text-xs font-semibold text-slate-700">{amc?.end || asset.amc_expiry_date || "No AMC Expiry Date"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Warranty Expiry</label>
                      <p className="text-xs font-semibold text-slate-700">{asset.warranty_expiry_date || "No Warranty Expiry Date"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "allocations" && (
            <div className="space-y-6">
              {/* Employee Allocations */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b pb-1.5">
                  <User className="h-4 w-4 text-[#00133c]" />
                  Employee Allocations ({empAllocations.length})
                </h4>
                {empAllocations.length === 0 ? (
                  <p className="text-xs text-slate-400 italic pl-1">No employee allocations recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {empAllocations.map((alloc: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{alloc.assigneeName}</p>
                          {alloc.assigneeId && <p className="text-[10px] text-slate-400 font-mono mt-0.5">Staff ID: {alloc.assigneeId}</p>}
                          {alloc.notes && <p className="text-[11px] text-slate-500 italic mt-1">Remark: {alloc.notes}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-flex rounded bg-[#00133c]/5 px-2 py-0.5 text-xs font-bold text-[#00133c]">
                            Qty: {alloc.quantity}
                          </span>
                          <p className="text-[10px] text-slate-400 mt-1">{alloc.allocatedDate}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Department Allocations */}
              <div className="border-t pt-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b pb-1.5">
                  <Building2 className="h-4 w-4 text-emerald-600" />
                  Department Allocations ({deptAllocations.length})
                </h4>
                {deptAllocations.length === 0 ? (
                  <p className="text-xs text-slate-400 italic pl-1">No department allocations recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {deptAllocations.map((alloc: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{alloc.assigneeName}</p>
                          {alloc.notes && <p className="text-[11px] text-slate-500 italic mt-1">Remark: {alloc.notes}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-flex rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800">
                            Qty: {alloc.quantity}
                          </span>
                          <p className="text-[10px] text-slate-400 mt-1">{alloc.allocatedDate}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Location Allocations */}
              <div className="border-t pt-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b pb-1.5">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  Location Deployments ({locAllocations.length})
                </h4>
                {locAllocations.length === 0 ? (
                  <p className="text-xs text-slate-400 italic pl-1">No location deployments recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {locAllocations.map((alloc: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{alloc.assigneeName}</p>
                          {alloc.notes && <p className="text-[11px] text-slate-500 italic mt-1">Note: {alloc.notes}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-flex rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-800">
                            Qty: {alloc.quantity}
                          </span>
                          <p className="text-[10px] text-slate-400 mt-1">{alloc.allocatedDate}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-4 border-t shrink-0 bg-slate-50">
          <button
            onClick={onClose}
            className="rounded-xl bg-[#00133c] px-5 py-2 text-xs font-bold text-white hover:bg-[#00133c]/90 transition shadow"
          >
            Close Record
          </button>
        </div>
      </div>
    </div>
  );
}
