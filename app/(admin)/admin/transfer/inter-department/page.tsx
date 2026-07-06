"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { ArrowLeftRight, Search, Landmark } from "lucide-react";

type SimpleAsset = {
  id: string;
  name: string;
  category: string;
  type: string;
  location: string;
  quantity: number;
};

export default function InterDepartmentTransferPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<SimpleAsset | null>(null);

  // Form Fields
  const [fromDept, setFromDept] = useState("");
  const [toDept, setToDept] = useState("");
  const [requestedBy, setRequestedBy] = useState("");
  const [remarks, setRemarks] = useState("");
  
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
    if (!fromDept || !toDept) {
      setActionMessage({ type: "error", text: "Please specify both source and target departments." });
      return;
    }
    if (fromDept.toLowerCase() === toDept.toLowerCase()) {
      setActionMessage({ type: "error", text: "Source and target departments must be different." });
      return;
    }
    if (!requestedBy) {
      setActionMessage({ type: "error", text: "Please specify who is requesting the transfer." });
      return;
    }

    setSubmitting(true);
    setActionMessage(null);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/transfers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          assetId: selectedAsset.id,
          assetName: selectedAsset.name,
          fromDept,
          toDept,
          transferType: "Inter-Department",
          requestedBy,
          remarks,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to submit transfer request");
      }

      setActionMessage({
        type: "success",
        text: `Inter-Department transfer request submitted successfully for ${selectedAsset.name}.`,
      });

      // Clear Form
      setFromDept("");
      setToDept("");
      setRequestedBy("");
      setRemarks("");
      setSelectedAsset(null);
      setSearchQuery("");
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to process transfer request." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Inter-Department Transfer"
        subtitle="Request transfer of physical custody between internal organizational departments"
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
              Inter-Department Transfer Request Form
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Asset Selection */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Select Asset to Transfer <span className="text-rose-500">*</span>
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
                                setFromDept(asset.location || "General Storage");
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
                  <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl p-3.5">
                    <div>
                      <div className="text-sm font-bold text-slate-800">{selectedAsset.name}</div>
                      <div className="text-xs text-slate-500 font-mono">ID: {selectedAsset.id}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAsset(null);
                        setFromDept("");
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
                  {/* Department Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">
                        From Department (Current Location) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fromDept}
                        onChange={(e) => setFromDept(e.target.value)}
                        className="w-full bg-slate-50 rounded-lg border border-slate-200 px-4 py-2 text-sm focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">
                        To Department (Target Location) <span className="text-rose-500">*</span>
                      </label>
                      <select
                        required
                        value={toDept}
                        onChange={(e) => setToDept(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-[#00133c]"
                      >
                        <option value="">-- Choose Target Department --</option>
                        <option value="Information Technology">Information Technology</option>
                        <option value="Finance & Accounts">Finance & Accounts</option>
                        <option value="Human Resources">Human Resources</option>
                        <option value="Procurement & Logistics">Procurement & Logistics</option>
                        <option value="Legal Cell">Legal Cell</option>
                        <option value="Operations & Support">Operations & Support</option>
                        <option value="Admin Office">Admin Office</option>
                      </select>
                    </div>
                  </div>

                  {/* Requester */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Requested By <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., John Doe (Store Manager)"
                      value={requestedBy}
                      onChange={(e) => setRequestedBy(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                    />
                  </div>

                  {/* Remarks */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Justification / Remarks</label>
                    <textarea
                      rows={3}
                      placeholder="Specify reason for department transfer..."
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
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
                {submitting ? "Submitting..." : "Submit Transfer Request"}
              </button>
            </form>
          </Card>
        </div>

        {/* Guidelines Sidebar */}
        <div>
          <Card className="p-6 bg-slate-50 border border-slate-200">
            <h4 className="text-md font-bold text-slate-800 mb-3 flex items-center gap-1.5 border-b pb-2">
              <Landmark className="h-5 w-5 text-blue-600" />
              Transfer Authorization
            </h4>
            <div className="space-y-3.5 text-sm text-slate-600">
              <p>
                <strong>Verification:</strong> Ensure that the asset is currently active and free of AMC maintenance hold-ups before initiating a transfer request.
              </p>
              <p>
                <strong>Approval:</strong> All department transfers require approval from the target department head and physical asset admin before custody updates are finalized.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
