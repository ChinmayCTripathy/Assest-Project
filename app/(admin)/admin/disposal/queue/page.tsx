"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Trash2, Check, X, FileSpreadsheet, RefreshCw, Eye } from "lucide-react";

type DisposalRecord = {
  id: string;
  assetId: string;
  assetName: string;
  disposalDate: string;
  method: string;
  reason: string;
  approvedBy: string;
  saleValue: number;
  status: "pending" | "approved" | "rejected";
  proposedBy?: string;
  quantity?: number;
};

export default function CondemnedQueuePage() {
  const [requests, setRequests] = useState<DisposalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Review Modal State
  const [activeRequest, setActiveRequest] = useState<DisposalRecord | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<DisposalRecord | null>(null);
  const [method, setMethod] = useState<"Auction" | "Scrap" | "E-Waste Recycling">("Scrap");
  const [saleValue, setSaleValue] = useState(0);
  const [buyer, setBuyer] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  const fetchRequests = async () => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/disposals`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load requests queue");
      const data = await res.json();
      setRequests(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [backendBase]);

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest) return;

    setSubmitting(true);
    setActionMessage(null);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "admin";
      
      const res = await fetch(`${backendBase}/disposals/${encodeURIComponent(activeRequest.id)}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: "approved",
          approvedBy: userEmail,
          method,
          saleValue,
          buyer,
        }),
      });

      if (!res.ok) throw new Error("Failed to approve condemnation request");

      setActionMessage({
        type: "success",
        text: `Request ${activeRequest.id} has been approved and marked as Disposed.`,
      });
      setActiveRequest(null);
      fetchRequests();
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to process request." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (id: string) => {
    setActionMessage(null);
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "admin";
      
      const res = await fetch(`${backendBase}/disposals/${encodeURIComponent(id)}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: "rejected",
          approvedBy: userEmail,
        }),
      });

      if (!res.ok) throw new Error("Failed to reject condemnation request");

      setActionMessage({
        type: "success",
        text: `Request ${id} has been rejected.`,
      });
      fetchRequests();
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to reject request." });
    }
  };

  const pendingRequests = requests.filter((req) => {
    if (req.status !== "pending") return false;

    const q = search.toLowerCase();
    const matchesSearch =
      req.id.toLowerCase().includes(q) ||
      req.assetId.toLowerCase().includes(q) ||
      req.assetName.toLowerCase().includes(q) ||
      (req.proposedBy && req.proposedBy.toLowerCase().includes(q)) ||
      req.reason.toLowerCase().includes(q);

    let matchesDate = true;
    const dateStr = req.disposalDate || (req as any).createdAt;
    if (dateStr) {
      const timeVal = new Date(dateStr).getTime();
      if (startDate) {
        const startTime = new Date(startDate).getTime();
        if (timeVal < startTime) matchesDate = false;
      }
      if (endDate) {
        const endTime = new Date(endDate).getTime() + 86400000;
        if (timeVal >= endTime) matchesDate = false;
      }
    }

    return matchesSearch && matchesDate;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Condemnation & Disposal Queue"
        subtitle="Authorize physical scrap processes, auction bids, and register salvage yields"
      />

      {actionMessage && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold border ${
            actionMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Search Queue</label>
          <input
            type="text"
            placeholder="Search by Request ID, Asset ID, Name or Proposer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none text-slate-700 font-medium"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none text-slate-700 font-medium"
          />
        </div>
      </div>

      <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm bg-white">
        <h4 className="text-md font-bold text-slate-800 p-5 border-b flex items-center justify-between">
          <span>Pending Committee Reviews ({pendingRequests.length})</span>
          <button
            onClick={() => { setLoading(true); fetchRequests(); }}
            className="p-1 text-slate-400 hover:text-[#00133c]"
            title="Refresh list"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </h4>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
          </div>
        ) : pendingRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            No pending condemnation requests matching selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b">
                <tr>
                  <th className="px-6 py-4">Request ID</th>
                  <th className="px-6 py-4">Asset Details</th>
                  <th className="px-6 py-4">Proposed By</th>
                  <th className="px-6 py-4">Qty</th>
                  <th className="px-6 py-4">Reason / Comments</th>
                  <th className="px-6 py-4 text-center">Process Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {pendingRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">
                      {req.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{req.assetName}</div>
                      <div className="text-xs text-slate-400 font-mono">ID: {req.assetId}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {req.proposedBy || "Auditor"}
                    </td>
                    <td className="px-6 py-4 text-slate-800 font-bold">
                      {req.quantity || 1}
                    </td>
                    <td className="px-6 py-4 text-slate-500 max-w-xs truncate" title={req.reason}>
                      {req.reason}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedRecord(req)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition inline-flex items-center"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setActiveRequest(req);
                            setSaleValue(0);
                            setBuyer("");
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold transition"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve Disposal
                        </button>
                        <button
                          onClick={() => handleReject(req.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 text-xs font-bold transition"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Approve Disposal Modal */}
      {activeRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">
              Approve Asset Disposal
            </h3>
            <form onSubmit={handleProcess} className="space-y-4">
              <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-700">
                <span className="font-semibold">Asset:</span> {activeRequest.assetName} ({activeRequest.assetId})
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Disposal Method <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={method}
                  onChange={(e) => setMethod(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-[#00133c]"
                >
                  <option value="Scrap">Scrap Metal/Plastic</option>
                  <option value="Auction">Open Salvage Auction</option>
                  <option value="E-Waste Recycling">Certified E-Waste Recycler</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Recovered Sale Value (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={saleValue}
                    onChange={(e) => setSaleValue(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    Buyer / Scrap Dealer (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Jagannath Scrap Traders"
                    value={buyer}
                    onChange={(e) => setBuyer(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t mt-4">
                <button
                  type="button"
                  onClick={() => setActiveRequest(null)}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? "Processing..." : "Approve & Dispose"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Trash2 className="h-5 w-5 text-rose-500" />
                Condemnation Request Details
              </h3>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-slate-400 hover:text-slate-600 transition text-2xl leading-none"
              >
                &times;
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Request ID</p>
                  <p className="text-sm font-semibold text-slate-800 font-mono mt-0.5">{selectedRecord.id}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Status</p>
                  <div className="mt-1">
                    <Badge
                      label={selectedRecord.status}
                      tone="warning"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-bold text-slate-400 uppercase">Asset Name</p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">{selectedRecord.assetName}</p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">Asset ID: {selectedRecord.assetId}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Proposed By</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedRecord.proposedBy || "Auditor"}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Quantity Proposed</p>
                  <p className="text-sm text-slate-700 font-bold mt-0.5">{selectedRecord.quantity || 1}</p>
                </div>
              </div>

              <div className="border-t pt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase">Reason / Justification for Condemnation</p>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
                  {selectedRecord.reason}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t mt-5">
              <button
                onClick={() => setSelectedRecord(null)}
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-bold text-white hover:bg-[#00133c]/90 transition shadow"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
