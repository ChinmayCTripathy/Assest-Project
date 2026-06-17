"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import {
  FileText,
  Loader2,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  TrendingUp,
  Boxes,
  ArrowRight,
  ShieldCheck,
  Building,
  FileSpreadsheet,
  Search
} from "lucide-react";

type Requisition = {
  id: string;
  assetName: string;
  assetType: string;
  category: string;
  quantity: number;
  requestedForLocation: {
    district: string;
    block: string;
    facility?: string;
  };
  justification: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "pending" | "approved" | "rejected";
  requestedBy: string;
  requestedAt: string;
};

type LocationStat = {
  location: string;
  active: number;
  maintenance: number;
  storage: number;
  total: number;
  addedDetails: {
    date: string;
    quantity: number;
    status: string;
  }[];
};

type MovementHist = {
  assetId: string;
  assetName: string;
  fromLocation: string;
  toLocation: string;
  quantity: number;
  movedAt: string;
  status: string;
};

type RequisitionContext = {
  locations: LocationStat[];
  movements: MovementHist[];
};

export default function ProcurementReviewPage() {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selected requisition for review
  const [selectedReq, setSelectedReq] = useState<Requisition | null>(null);
  const [reqContext, setReqContext] = useState<RequisitionContext | null>(null);
  const [loadingContext, setLoadingContext] = useState(false);

  // Review states
  const [remarks, setRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showPOForm, setShowPOForm] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  // PO form fields
  const [poTo, setPoTo] = useState("");
  const [poFrom, setPoFrom] = useState("OSMCL Central Store");
  const [poQuantity, setPoQuantity] = useState(0);

  // Search and Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const getHeaders = () => {
    const role = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
    return {
      "ngrok-skip-browser-warning": "true",
      ...(role ? { "x-user-role": role } : {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      ...(email ? { "x-user-email": email } : {})
    };
  };

  const loadPendingRequisitions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${base}/requisitions?status=pending`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to fetch pending requisitions");
      const data = await res.json();
      setRequisitions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingRequisitions();
  }, []);

  const selectRequisition = async (req: Requisition) => {
    setSelectedReq(req);
    setRemarks("");
    setShowPOForm(false);
    setSuccessMessage("");
    setError("");
    setLoadingContext(true);
    
    // Set initial PO fields
    setPoQuantity(req.quantity);
    setPoTo(`${req.requestedForLocation.facility || req.requestedForLocation.block}, ${req.requestedForLocation.district}`);

    try {
      const res = await fetch(`${base}/requisitions/${req.id}/context`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setReqContext(data);
      }
    } catch (err) {
      console.error("Failed to load requisition stats", err);
    } finally {
      setLoadingContext(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedReq) return;
    setActionLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      // 1. Update requisition status to approved
      const res = await fetch(`${base}/requisitions/${selectedReq.id}/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify({ reviewRemarks: remarks })
      });

      if (!res.ok) throw new Error("Failed to approve requisition");
      
      // 2. Generate PO in backend
      const resPO = await fetch(`${base}/purchase-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify({
          item: selectedReq.assetName,
          quantity: poQuantity,
          to: poTo,
          from: poFrom,
          currentStock: 0,
          minRequired: 5,
          reorderPoint: 3
        })
      });

      if (!resPO.ok) throw new Error("Requisition approved, but Purchase Order creation failed.");

      setSuccessMessage("Requisition approved and Purchase Order created successfully.");
      setSelectedReq(null);
      setReqContext(null);
      loadPendingRequisitions();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedReq) return;
    if (!remarks) {
      setError("Please provide comments/rejection remarks.");
      return;
    }
    setActionLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const res = await fetch(`${base}/requisitions/${selectedReq.id}/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify({ reviewRemarks: remarks })
      });

      if (!res.ok) throw new Error("Failed to reject requisition");
      
      setSuccessMessage("Requisition rejected successfully.");
      setSelectedReq(null);
      setReqContext(null);
      loadPendingRequisitions();
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setActionLoading(false);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case "low":
        return "neutral";
      case "medium":
        return "info";
      case "high":
        return "warning";
      case "critical":
        return "danger";
      default:
        return "neutral";
    }
  };

  const uniqueTypes = Array.from(new Set(requisitions.map(r => r.assetType).filter(Boolean)));
  const uniqueCategories = Array.from(new Set(requisitions.map(r => r.category).filter(Boolean)));

  const filteredRequisitions = requisitions.filter(req => {
    const matchesSearch = req.assetName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.requestedForLocation.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.requestedForLocation.block.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPriority = !priorityFilter || req.priority === priorityFilter;
    const matchesType = !typeFilter || req.assetType === typeFilter;
    const matchesCategory = !categoryFilter || req.category === categoryFilter;

    return matchesSearch && matchesPriority && matchesType && matchesCategory;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asset Procurement Review & Approvals"
        subtitle="Verify pending asset requisitions, review equipment distribution statistics context, and release Purchase Orders."
      />

      {successMessage && (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-600 shadow-sm flex items-center gap-2">
          <CheckCircle className="h-5 w-5" />
          {successMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-600 shadow-sm flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Pending List */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Boxes className="h-4 w-4 text-indigo-600" />
              Pending Requisitions ({filteredRequisitions.length})
            </h3>

            {/* Search & Filters */}
            <div className="space-y-3 mb-4">
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by ID, name, location..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 transition"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold outline-none focus:border-indigo-500 transition cursor-pointer"
                >
                  <option value="">All Types</option>
                  {uniqueTypes.map((t, idx) => (
                    <option key={idx} value={t}>{t}</option>
                  ))}
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold outline-none focus:border-indigo-500 transition cursor-pointer"
                >
                  <option value="">All Categories</option>
                  {uniqueCategories.map((c, idx) => (
                    <option key={idx} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold outline-none focus:border-indigo-500 transition cursor-pointer"
                >
                  <option value="">All Priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              {(searchQuery || typeFilter || categoryFilter || priorityFilter) && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("");
                    setCategoryFilter("");
                    setPriorityFilter("");
                  }}
                  className="w-full text-center text-[10px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100/70 py-1 rounded transition"
                >
                  Reset Filters
                </button>
              )}
            </div>

            {loading ? (
              <div className="flex justify-center py-20 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
              </div>
            ) : filteredRequisitions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
                <ShieldCheck className="h-10 w-10 text-slate-300" />
                <p className="text-xs font-semibold text-slate-600">No matching requisitions found.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequisitions.map((req) => (
                  <div
                    key={req.id}
                    onClick={() => selectRequisition(req)}
                    className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between gap-3 ${
                      selectedReq?.id === req.id
                        ? "border-indigo-500 bg-indigo-50/10 shadow-sm"
                        : "border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{req.assetName}</span>
                      <Badge label={req.priority} tone={getPriorityBadge(req.priority)} />
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{req.requestedForLocation.block}, {req.requestedForLocation.district}</span>
                      </div>
                      <span className="font-bold text-slate-800">{req.quantity} units</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Context Enriched Review Panel */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedReq ? (
            <Card className="p-6 h-full flex flex-col justify-center items-center text-slate-400 gap-3 min-h-[300px]">
              <FileSpreadsheet className="h-10 w-10 text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">Select Requisition to Review</p>
              <p className="text-[10px] text-slate-400 max-w-xs text-center">Click on any pending indent from the left list to fetch real-time asset distributions context and make informed decisions.</p>
            </Card>
          ) : (
            <Card className="p-6 space-y-6">
              
              {/* Indent details */}
              <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-slate-900">{selectedReq.assetName}</h3>
                  <Badge label={selectedReq.priority} tone={getPriorityBadge(selectedReq.priority)} />
                </div>
                <p className="text-xs text-slate-600 font-normal leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <strong>Justification:</strong> {selectedReq.justification || "No justification provided."}
                </p>
              </div>

              {/* Context Enriched stats */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider text-indigo-600">
                  <TrendingUp className="h-4 w-4" />
                  Asset Distribution Context (Matching Types)
                </h4>

                {loadingContext ? (
                  <div className="flex justify-center py-10 text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                  </div>
                ) : !reqContext ? (
                  <p className="text-xs text-slate-400 italic">No context retrieved.</p>
                ) : (
                  <div className="space-y-4">
                    {/* Location stats */}
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Facility Inventories</span>
                      {reqContext.locations.length === 0 ? (
                        <p className="text-xs text-slate-400 italic font-medium">This asset type does not exist anywhere else in the state.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {reqContext.locations.map((loc, idx) => (
                            <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200/60 shadow-sm flex flex-col justify-between gap-2 text-xs">
                              <div>
                                <span className="font-bold text-slate-800 flex items-center gap-1">
                                  <Building className="h-3.5 w-3.5 text-slate-400" />
                                  {loc.location}
                                </span>
                                
                                {loc.addedDetails && loc.addedDetails.length > 0 && (
                                  <div className="mt-2 space-y-1 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                    <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Registration History</span>
                                    {loc.addedDetails.map((det, detIdx) => (
                                      <div key={detIdx} className="flex justify-between items-center text-[10px] text-slate-500">
                                        <span className="font-medium">{det.quantity} qty ({det.status})</span>
                                        <span className="font-bold text-slate-600">{det.date}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              
                              <div className="grid grid-cols-3 gap-1 text-[10px] font-bold text-center mt-1">
                                <div className="bg-emerald-50 text-emerald-700 p-1 rounded">
                                  <span>{loc.active}</span>
                                  <span className="block text-[8px] font-normal opacity-70">Active</span>
                                </div>
                                <div className="bg-amber-50 text-amber-700 p-1 rounded">
                                  <span>{loc.maintenance}</span>
                                  <span className="block text-[8px] font-normal opacity-70">Maint</span>
                                </div>
                                <div className="bg-slate-100 text-slate-600 p-1 rounded">
                                  <span>{loc.storage}</span>
                                  <span className="block text-[8px] font-normal opacity-70">Store</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Forwarding history */}
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Recent Forwarding Movements</span>
                      {reqContext.movements.length === 0 ? (
                        <p className="text-xs text-slate-400 italic font-medium">No movement history matches this asset type.</p>
                      ) : (
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                          {reqContext.movements.map((mv, idx) => (
                            <div key={idx} className="flex items-center justify-between text-[11px] p-2 bg-slate-50 border border-slate-100 rounded-lg text-slate-600">
                              <div className="flex items-center gap-2">
                                <strong className="text-slate-800">{mv.quantity} qty</strong>
                                <span className="text-[9px] text-slate-400 font-bold uppercase shrink-0 border border-slate-200 px-1 rounded bg-white">{mv.assetId}</span>
                                <span>{mv.fromLocation}</span>
                                <ArrowRight className="h-3 w-3 text-slate-400" />
                                <span className="font-semibold text-slate-700">{mv.toLocation}</span>
                              </div>
                              <span className="text-[9.5px] text-slate-400 font-semibold">{new Date(mv.movedAt).toLocaleDateString()}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Review Remarks */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Review Remarks / Comments *
                  </label>
                  <textarea
                    required
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={2}
                    placeholder="Enter approval reasons or rejection grounds..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>

                {/* PO generation pre-fill layout */}
                {showPOForm ? (
                  <div className="p-4 bg-indigo-50/20 rounded-xl border border-indigo-100/40 space-y-3 animate-in fade-in slide-in-from-top-4 duration-200">
                    <h5 className="text-xs font-bold text-indigo-700 flex items-center gap-1.5 uppercase tracking-wider">
                      <FileText className="h-4 w-4" />
                      Configure Purchase Order (PO) Details
                    </h5>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block text-slate-400 mb-1">Destination Location (To)</label>
                        <input
                          type="text"
                          required
                          value={poTo}
                          onChange={(e) => setPoTo(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Source Store (From)</label>
                        <input
                          type="text"
                          required
                          value={poFrom}
                          onChange={(e) => setPoFrom(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    
                    <div className="flex gap-2 justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => setShowPOForm(false)}
                        className="rounded bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleApprove}
                        disabled={actionLoading}
                        className="inline-flex items-center gap-1.5 rounded bg-indigo-600 text-white px-4 py-1.5 text-xs font-bold hover:bg-indigo-700 transition"
                      >
                        {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Generate PO & Approve
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={handleReject}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 text-rose-600 bg-rose-50/30 hover:bg-rose-50 px-4 py-2.5 text-xs font-bold transition"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject Request
                    </button>
                    <button
                      onClick={() => setShowPOForm(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-indigo-600/10 transition"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Approve & Pre-fill PO
                    </button>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
