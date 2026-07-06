"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Trash2, Search, HelpCircle } from "lucide-react";

type SimpleAsset = {
  id: string;
  name: string;
  category: string;
  type: string;
  location: string;
  quantity: number;
};

export default function RaiseCondemnationPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<SimpleAsset | null>(null);

  // Form Fields
  const [reason, setReason] = useState("");
  const [proposedBy, setProposedBy] = useState("");
  const [quantity, setQuantity] = useState(1);
  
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
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) {
      setActionMessage({ type: "error", text: "Please select an asset." });
      return;
    }
    if (!reason.trim()) {
      setActionMessage({ type: "error", text: "Please specify the reason for condemnation." });
      return;
    }
    if (!proposedBy) {
      setActionMessage({ type: "error", text: "Please specify who is proposing this request." });
      return;
    }
    if (quantity <= 0) {
      setActionMessage({ type: "error", text: "Quantity must be greater than 0." });
      return;
    }

    setSubmitting(true);
    setActionMessage(null);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/disposals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          assetId: selectedAsset.id,
          assetName: selectedAsset.name,
          reason,
          proposedBy,
          quantity,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to submit condemnation request");
      }

      setActionMessage({
        type: "success",
        text: `Condemnation request raised successfully for ${selectedAsset.name}. Asset status flagged as Pending Disposal.`,
      });

      // Clear Form
      setReason("");
      setProposedBy("");
      setQuantity(1);
      setSelectedAsset(null);
      setSearchQuery("");
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to submit request." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Raise Condemnation Request"
        subtitle="Submit obsolete, damaged, or unserviceable assets for condemnation committee review"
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
              <Trash2 className="h-5 w-5 text-[#00133c]" />
              Asset Condemnation Form
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Asset Selection */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Select Asset to Condemn <span className="text-rose-500">*</span>
                </label>
                {!selectedAsset ? (
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search asset by name or ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                    />
                    {searchQuery.trim() && (
                      <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-10 divide-y">
                        {loading ? (
                          <div className="p-3 text-sm text-slate-500">Loading...</div>
                        ) : filteredAssets.length === 0 ? (
                          <div className="p-3 text-sm text-slate-500">No assets found</div>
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
                              <span className="text-xs text-slate-400 font-mono">{asset.id}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-rose-50 border border-rose-200 rounded-xl p-3.5">
                    <div>
                      <div className="text-sm font-bold text-slate-800">{selectedAsset.name}</div>
                      <div className="text-xs text-slate-500 font-mono">ID: {selectedAsset.id}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedAsset(null)}
                      className="rounded bg-white/80 border px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Change
                    </button>
                  </div>
                )}
              </div>

              {selectedAsset && (
                <>
                  {/* Quantity to Condemn */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Quantity to Condemn (Max {selectedAsset.quantity}) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={selectedAsset.quantity}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c]"
                    />
                  </div>

                  {/* Proposed By */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Proposed By (Officer/Auditor) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., John Doe (Chief Auditor)"
                      value={proposedBy}
                      onChange={(e) => setProposedBy(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                    />
                  </div>

                  {/* Reason */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Reason for Condemnation <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Specify reasons: obsolete version, heavy wear-and-tear, scrap condition..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting || !selectedAsset}
                className="w-full rounded-lg bg-[#00133c] py-2.5 text-sm font-bold text-white hover:bg-opacity-90 disabled:opacity-50 transition-colors"
              >
                {submitting ? "Submitting Request..." : "Raise Request"}
              </button>
            </form>
          </Card>
        </div>

        {/* Info Sidebar */}
        <div>
          <Card className="p-6 bg-slate-50 border border-slate-200">
            <h4 className="text-md font-bold text-slate-800 mb-3 flex items-center gap-1.5 border-b pb-2">
              <HelpCircle className="h-5 w-5 text-blue-600" />
              Condemnation Rules
            </h4>
            <div className="space-y-3.5 text-sm text-slate-600">
              <p>
                <strong>Process:</strong> Once raised, assets are flagged in the system and cannot be transferred or allocated until reviewed by the committee.
              </p>
              <p>
                <strong>Disposal:</strong> Approved requests are moved to the Scrap/Auction queue to recover salvage value.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
