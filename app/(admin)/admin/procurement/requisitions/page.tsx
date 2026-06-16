"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FileText,
  Plus,
  Search,
  Loader2,
  Calendar,
  MapPin,
  Clock,
  Download,
  AlertCircle,
  X,
  FileSpreadsheet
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
  reviewedBy?: string;
  reviewedAt?: string;
  reviewRemarks?: string;
};

export default function RequisitionsPage() {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Requisition Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assetName, setAssetName] = useState("");
  const [assetType, setAssetType] = useState("");
  const [category, setCategory] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [facility, setFacility] = useState("");
  const [justification, setJustification] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "critical">("medium");

  // Details Modal
  const [selectedReq, setSelectedReq] = useState<Requisition | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  const loadRequisitions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${base}/requisitions`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to fetch requisitions");
      const data = await res.json();
      setRequisitions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequisitions();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName || !quantity || !district || !block) {
      setError("Please fill in Asset Name, Quantity, District and Block.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const payload = {
        assetName,
        assetType,
        category,
        quantity: Number(quantity),
        requestedForLocation: {
          district,
          block,
          facility
        },
        justification,
        priority
      };

      const res = await fetch(`${base}/requisitions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create requisition");
      }

      await loadRequisitions();
      // Reset
      setAssetName("");
      setAssetType("");
      setCategory("");
      setQuantity(1);
      setDistrict("");
      setBlock("");
      setFacility("");
      setJustification("");
      setPriority("medium");
      setIsModalOpen(false);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadReqPDF = (req: Requisition) => {
    const doc = new jsPDF();

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Asset Requisition Indent", 14, 20);

    const rows = [
      ["Requisition ID", req.id],
      ["Asset Requested", req.assetName],
      ["Type / Category", `${req.assetType || "-"} / ${req.category || "-"}`],
      ["Quantity", req.quantity.toString()],
      ["Destination Location", `${req.requestedForLocation.facility || "-"}, ${req.requestedForLocation.block}, ${req.requestedForLocation.district}`],
      ["Justification", req.justification || "-"],
      ["Priority Level", req.priority.toUpperCase()],
      ["Status", req.status.toUpperCase()],
      ["Requested By", req.requestedBy],
      ["Requested Date", new Date(req.requestedAt).toLocaleString()],
      ["Reviewed By", req.reviewedBy || "-"],
      ["Reviewed Date", req.reviewedAt ? new Date(req.reviewedAt).toLocaleString() : "-"],
      ["Review Remarks", req.reviewRemarks || "-"]
    ];

    autoTable(doc, {
      startY: 30,
      head: [["Indent Field", "Information Details"]],
      body: rows,
      theme: "grid",
      styles: { fontSize: 10 },
      headStyles: { fillColor: [79, 70, 229], textColor: 255 }
    });

    doc.save(`${req.id}-requisition.pdf`);
  };

  const uniqueTypes = Array.from(new Set(requisitions.map(r => r.assetType).filter(Boolean)));
  const uniqueCategories = Array.from(new Set(requisitions.map(r => r.category).filter(Boolean)));

  const filteredReqs = requisitions.filter(r => {
    const matchesSearch = r.assetName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.requestedForLocation.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.requestedForLocation.block.toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesType = !typeFilter || r.assetType === typeFilter;
    const matchesCategory = !categoryFilter || r.category === categoryFilter;
    const matchesPriority = !priorityFilter || r.priority === priorityFilter;
    const matchesStatus = !statusFilter || r.status === statusFilter;
    
    return matchesSearch && matchesType && matchesCategory && matchesPriority && matchesStatus;
  });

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

  const getStatusBadge = (s: string) => {
    switch (s) {
      case "pending":
        return "warning";
      case "approved":
        return "success";
      case "rejected":
        return "danger";
      default:
        return "neutral";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Asset Requisitions & Indents"
          subtitle="Raise requisitions for medical assets and check approval updates across department locations."
        />
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition"
        >
          <Plus className="h-5 w-5" />
          New Requisition
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-4 bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[240px]">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search indents by ID, asset, or location..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs outline-none focus:border-indigo-500 transition"
            />
          </div>
          
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="">All Asset Types</option>
            {uniqueTypes.map((t, idx) => (
              <option key={idx} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="">All Categories</option>
            {uniqueCategories.map((c, idx) => (
              <option key={idx} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          {(typeFilter || categoryFilter || priorityFilter || statusFilter || searchQuery) && (
            <button
              onClick={() => {
                setTypeFilter("");
                setCategoryFilter("");
                setPriorityFilter("");
                setStatusFilter("");
                setSearchQuery("");
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 px-3 py-2 rounded-lg transition"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Logs Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading requisition logs...</p>
          </div>
        ) : filteredReqs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
            <FileSpreadsheet className="h-12 w-12 text-slate-300" />
            <p className="text-sm font-medium">No requisitions logged yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Req ID</th>
                  <th className="px-6 py-4">Asset Requested</th>
                  <th className="px-6 py-4">Asset Type</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Qty</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Requested Date</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {filteredReqs.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4 font-bold text-slate-900">{req.id}</td>
                    <td className="px-6 py-4 font-semibold text-slate-800">{req.assetName}</td>
                    <td className="px-6 py-4 text-slate-600">{req.assetType || "-"}</td>
                    <td className="px-6 py-4 text-slate-600">{req.category || "-"}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{req.quantity}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                        <div className="flex flex-col">
                          <span>{req.requestedForLocation.block}</span>
                          <span className="text-[10px] text-slate-400">{req.requestedForLocation.district}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge label={req.priority} tone={getPriorityBadge(req.priority)} />
                    </td>
                    <td className="px-6 py-4">
                      <Badge label={req.status} tone={getStatusBadge(req.status)} />
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {new Date(req.requestedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedReq(req)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 transition"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2 shrink-0">
              <Plus className="h-5 w-5 text-indigo-600" />
              New Asset Requisition Indent
            </h2>

            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm font-medium text-rose-600 shrink-0">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-1 flex-1">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Asset Name *</label>
                <input
                  type="text"
                  required
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="e.g. Oxygen Concentrator 10L"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Asset Type</label>
                  <input
                    type="text"
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value)}
                    placeholder="e.g. Oxygen Therapy"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Critical Care"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantity Requested *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Priority *</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              {/* Location */}
              <div className="border-t border-slate-100 pt-3 space-y-3">
                <label className="block text-sm font-bold text-slate-900">Delivery Destination *</label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">District *</label>
                    <input
                      type="text"
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g. Cuttack"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Block *</label>
                    <input
                      type="text"
                      required
                      value={block}
                      onChange={(e) => setBlock(e.target.value)}
                      placeholder="e.g. Barabati"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Facility Name / Warehouse</label>
                  <input
                    type="text"
                    value={facility}
                    onChange={(e) => setFacility(e.target.value)}
                    placeholder="e.g. CHC Barabati"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Justification */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Requirement Justification</label>
                <textarea
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  rows={3}
                  placeholder="Explain why this equipment is needed..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/10 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Submitting..." : "Submit Indent"}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Details View Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setSelectedReq(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              Indent Detail: {selectedReq.id}
            </h3>

            <div className="space-y-4 text-xs mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Asset Requested</span>
                  <span className="font-bold text-slate-800">{selectedReq.assetName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Quantity</span>
                  <span className="font-bold text-slate-800">{selectedReq.quantity} units</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Destination Location</span>
                <span className="font-semibold text-slate-700">
                  {selectedReq.requestedForLocation.facility ? `${selectedReq.requestedForLocation.facility}, ` : ""}
                  {selectedReq.requestedForLocation.block}, {selectedReq.requestedForLocation.district}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Priority</span>
                  <Badge label={selectedReq.priority} tone={getPriorityBadge(selectedReq.priority)} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Status</span>
                  <Badge label={selectedReq.status} tone={getStatusBadge(selectedReq.status)} />
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Justification</span>
                <p className="text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-1 font-normal">
                  {selectedReq.justification || "No justification provided."}
                </p>
              </div>

              {selectedReq.status !== "pending" && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reviewed By</span>
                      <span className="font-semibold text-slate-700">{selectedReq.reviewedBy}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reviewed Date</span>
                      <span className="font-semibold text-slate-700">{selectedReq.reviewedAt ? new Date(selectedReq.reviewedAt).toLocaleDateString() : "-"}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Review Remarks</span>
                    <p className="text-slate-600 bg-indigo-50/20 p-2.5 rounded-lg border border-indigo-100/40 mt-1 font-normal">
                      {selectedReq.reviewRemarks || "No remarks provided."}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => downloadReqPDF(selectedReq)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 text-white px-4 py-2 text-xs font-bold shadow-md hover:bg-indigo-700 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Indent PDF
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
