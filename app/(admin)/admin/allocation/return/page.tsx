"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { ArrowLeftRight, Search, FileText } from "lucide-react";

type Allocation = {
  id: string;
  type: string;
  assigneeName: string;
  assigneeId?: string;
  quantity: number;
  allocatedDate: string;
  notes?: string;
};

type SimpleAsset = {
  id: string;
  name: string;
  category: string;
  type: string;
  status: string;
  quantity: number;
  allocations?: Allocation[];
};

export default function ReturnAssetPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<SimpleAsset | null>(null);

  // Form Fields
  const [selectedAllocId, setSelectedAllocId] = useState("");
  const [returnQty, setReturnQty] = useState(1);
  const [condition, setCondition] = useState<"Good" | "Needs Repair" | "Damaged">("Good");
  
  const [actionMessage, setActionMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/assets/admin-list`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load assets");
        const data = await res.json();
        setAssets(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssets();
  }, [backendBase]);

  const filteredAssets = assets.filter(a =>
    (a.allocations && a.allocations.length > 0) &&
    (a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
     a.id.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) {
      setActionMessage({ type: "error", text: "Please select an asset." });
      return;
    }
    if (!selectedAllocId) {
      setActionMessage({ type: "error", text: "Please select an active allocation record." });
      return;
    }
    if (returnQty <= 0) {
      setActionMessage({ type: "error", text: "Return quantity must be positive." });
      return;
    }

    setSubmitting(true);
    setActionMessage(null);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/assets/${encodeURIComponent(selectedAsset.id)}/return`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          allocationId: selectedAllocId,
          returnedQuantity: returnQty,
          condition,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to return asset");
      }

      setActionMessage({
        type: "success",
        text: `Successfully returned asset back to inventory. Condition logged as: ${condition}`,
      });

      // Reset Form
      setSelectedAllocId("");
      setReturnQty(1);
      setCondition("Good");
      setSelectedAsset(null);
      setSearchQuery("");

      // Refresh list
      const freshRes = await fetch(`${backendBase}/assets/admin-list`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (freshRes.ok) {
        const freshData = await freshRes.json();
        setAssets(freshData || []);
      }
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to process return request." });
    } finally {
      setSubmitting(false);
    }
  };

  const activeAllocation = selectedAsset?.allocations?.find(a => a.id === selectedAllocId);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Return Asset"
        subtitle="Process asset returns, inspect physical condition, and update stock counts"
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2">
              <ArrowLeftRight className="h-5 w-5 text-[#00133c]" />
              Return Processing Form
            </h3>

            <form onSubmit={handleReturn} className="space-y-5">
              {/* Asset Selection */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Select Asset to Return <span className="text-rose-500">*</span>
                </label>
                {!selectedAsset ? (
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search allocated asset by name or ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                    />
                    {searchQuery.trim() && (
                      <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-10 divide-y">
                        {loading ? (
                          <div className="p-3 text-sm text-slate-500">Loading...</div>
                        ) : filteredAssets.length === 0 ? (
                          <div className="p-3 text-sm text-slate-500">No assets with active allocations found</div>
                        ) : (
                          filteredAssets.map((asset) => (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() => {
                                setSelectedAsset(asset);
                                setSearchQuery("");
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-slate-50 text-sm font-medium text-slate-700 flex justify-between"
                            >
                              <span>{asset.name}</span>
                              <span className="text-xs text-slate-400 font-mono">
                                ({asset.allocations?.length || 0} allocs)
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl p-3.5">
                    <div>
                      <div className="text-sm font-bold text-slate-800">{selectedAsset.name}</div>
                      <div className="text-xs text-slate-500 font-mono">ID: {selectedAsset.id}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAsset(null);
                        setSelectedAllocId("");
                      }}
                      className="rounded bg-white/80 border px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Change
                    </button>
                  </div>
                )}
              </div>

              {selectedAsset && (
                <>
                  {/* Select Allocation Record */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Select Active Allocation Record <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={selectedAllocId}
                      onChange={(e) => {
                        setSelectedAllocId(e.target.value);
                        const al = selectedAsset.allocations?.find(a => a.id === e.target.value);
                        if (al) setReturnQty(al.quantity);
                      }}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-[#00133c]"
                    >
                      <option value="">-- Choose Allocation --</option>
                      {selectedAsset.allocations?.map((alloc) => (
                        <option key={alloc.id} value={alloc.id}>
                          Assigned to: {alloc.assigneeName} ({alloc.type}) — Qty: {alloc.quantity}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeAllocation && (
                    <>
                      {/* Quantity */}
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">
                          Quantity to Return (Max {activeAllocation.quantity}) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          max={activeAllocation.quantity}
                          value={returnQty}
                          onChange={(e) => setReturnQty(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c]"
                        />
                      </div>

                      {/* Condition Check */}
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">
                          Inspect Physical Condition <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(["Good", "Needs Repair", "Damaged"] as const).map((cond) => (
                            <button
                              key={cond}
                              type="button"
                              onClick={() => setCondition(cond)}
                              className={`border rounded-lg p-2.5 text-sm font-bold transition-all ${
                                condition === cond
                                  ? cond === "Good"
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : cond === "Needs Repair"
                                    ? "bg-amber-500 text-white border-amber-500"
                                    : "bg-rose-600 text-white border-rose-600"
                                  : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
                              }`}
                            >
                              {cond}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={submitting || !selectedAllocId}
                className="w-full rounded-lg bg-[#00133c] py-2.5 text-sm font-bold text-white hover:bg-opacity-90 disabled:opacity-50 transition-colors"
              >
                {submitting ? "Processing Return..." : "Process Return"}
              </button>
            </form>
          </Card>
        </div>

        {/* Info Sidebar */}
        <div>
          <Card className="p-6 bg-slate-50 border border-slate-200">
            <h4 className="text-md font-bold text-slate-800 mb-3 flex items-center gap-1.5 border-b pb-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Return Guidelines
            </h4>
            <div className="space-y-3.5 text-sm text-slate-600">
              <p>
                <strong>Inspection:</strong> Verify the serial number and inspect for physical structural damages or electrical/mechanical failures.
              </p>
              <p>
                <strong>Log Condition:</strong>
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                <li><strong className="text-emerald-600">Good:</strong> Re-enters active available inventory inventory automatically.</li>
                <li><strong className="text-amber-500">Needs Repair:</strong> Flagged for servicing schedule.</li>
                <li><strong className="text-rose-600">Damaged:</strong> Moved to review queue for repair evaluation or condemnation committee.</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
