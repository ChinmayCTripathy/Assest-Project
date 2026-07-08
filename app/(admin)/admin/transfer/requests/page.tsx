"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { ArrowLeftRight, Check, X, FileText, Eye } from "lucide-react";
import { Badge } from "@/app/components/Badge";

type TransferRequest = {
  id: string;
  assetId: string;
  assetName: string;
  fromDept: string;
  toDept: string;
  transferType: "Inter-Department" | "Inter-Office";
  status: "pending" | "approved" | "rejected";
  requestedBy: string;
  remarks?: string;
  requestedAt: string;
};

export default function TransferRequestsPage() {
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<TransferRequest | null>(null);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  const fetchRequests = async () => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/transfers`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load transfer requests");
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

  const handleAction = async (id: string, newStatus: "approved" | "rejected") => {
    setActionMessage(null);
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "admin";
      const res = await fetch(`${backendBase}/transfers/${encodeURIComponent(id)}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: newStatus,
          approvedBy: userEmail,
          remarks: `${newStatus.toUpperCase()} via administration transfer inbox panel.`,
        }),
      });

      if (!res.ok) throw new Error("Failed to update transfer request status");
      
      setActionMessage({
        type: "success",
        text: `Transfer request ${id} has been successfully ${newStatus}.`,
      });
      fetchRequests();
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to update transfer request." });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Transfer Requests Inbox"
        subtitle="Review and authorize internal inter-department and inter-office asset movement request queues"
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

      <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm">
        {loading ? (
          <div className="flex justify-center py-12 bg-white">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 bg-white">
            No transfer requests found in the history log.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Request ID</th>
                  <th className="px-6 py-4">Asset Details</th>
                  <th className="px-6 py-4">Transfer Route</th>
                  <th className="px-6 py-4">Requester</th>
                  <th className="px-6 py-4">Remarks</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-semibold text-slate-600">
                      {req.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800">{req.assetName}</div>
                      <div className="text-xs text-slate-400 font-mono">ID: {req.assetId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-[#00133c] bg-[#00133c]/5 px-2 py-0.5 rounded w-max mb-1">
                          {req.transferType}
                        </span>
                        <div className="text-xs text-slate-600">
                          <span className="font-semibold">From:</span> {req.fromDept}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          <span className="font-semibold">To:</span> {req.toDept}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <div>{req.requestedBy}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(req.requestedAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 max-w-xs truncate" title={req.remarks}>
                      {req.remarks || "-"}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        label={req.status}
                        tone={
                          req.status === "approved"
                            ? "success"
                            : req.status === "rejected"
                            ? "critical"
                            : "warning"
                        }
                      />
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setSelectedRequest(req)}
                          className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {req.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleAction(req.id, "approved")}
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 transition"
                              title="Approve Request"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleAction(req.id, "rejected")}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition"
                              title="Reject Request"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 transform scale-100 transition-all duration-300">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <ArrowLeftRight className="h-5 w-5 text-[#00133c]" />
                Transfer Request Details
              </h3>
              <button
                onClick={() => setSelectedRequest(null)}
                className="text-slate-400 hover:text-slate-600 transition text-2xl leading-none"
              >
                &times;
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Request ID</p>
                  <p className="text-sm font-semibold text-slate-800 font-mono mt-0.5">{selectedRequest.id}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Status</p>
                  <div className="mt-1">
                    <Badge
                      label={selectedRequest.status}
                      tone={
                        selectedRequest.status === "approved"
                          ? "success"
                          : selectedRequest.status === "rejected"
                          ? "critical"
                          : "warning"
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-bold text-slate-400 uppercase">Asset Name</p>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">{selectedRequest.assetName}</p>
                <p className="text-xs text-slate-400 font-mono mt-0.5">Asset ID: {selectedRequest.assetId}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">From Department</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedRequest.fromDept}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">To Department</p>
                  <p className="text-sm text-slate-700 mt-0.5">{selectedRequest.toDept}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t pt-3">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Transfer Type</p>
                  <p className="text-xs font-bold text-[#00133c] bg-[#00133c]/5 px-2 py-0.5 rounded w-max mt-1">
                    {selectedRequest.transferType}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase">Requested Date</p>
                  <p className="text-sm text-slate-700 mt-0.5">
                    {new Date(selectedRequest.requestedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="border-t pt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase">Remarks / Request Reason</p>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">
                  {selectedRequest.remarks || "No remarks provided."}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t mt-5 gap-2">
              <button
                onClick={() => setSelectedRequest(null)}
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
