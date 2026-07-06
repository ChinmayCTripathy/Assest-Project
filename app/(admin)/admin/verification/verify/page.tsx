"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { ClipboardCheck, Search, ShieldCheck } from "lucide-react";

type SimpleAsset = {
  id: string;
  name: string;
  category: string;
  type: string;
  location: string;
  quantity: number;
};

export default function VerifyAssetPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<SimpleAsset | null>(null);

  // Form Fields
  const [verificationStatus, setVerificationStatus] = useState<"Verified" | "Discrepancy" | "Missing">("Verified");
  const [verifiedBy, setVerifiedBy] = useState("");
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

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) {
      setActionMessage({ type: "error", text: "Please select an asset." });
      return;
    }
    if (!verifiedBy) {
      setActionMessage({ type: "error", text: "Please specify the auditor name." });
      return;
    }

    setSubmitting(true);
    setActionMessage(null);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/verifications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          assetId: selectedAsset.id,
          assetName: selectedAsset.name,
          verificationStatus,
          verifiedBy,
          remarks,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to submit verification request");
      }

      setActionMessage({
        type: "success",
        text: `Asset ${selectedAsset.name} verified successfully. Status logged: ${verificationStatus}.`,
      });

      // Clear Form
      setVerifiedBy("");
      setRemarks("");
      setSelectedAsset(null);
      setSearchQuery("");
    } catch (err: any) {
      setActionMessage({ type: "error", text: err.message || "Failed to process verification log." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Physical Verification Audits"
        subtitle="Log physical audits, verify active quantities, and flag discrepancies"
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
              <ClipboardCheck className="h-5 w-5 text-[#00133c]" />
              New Physical Audit Entry
            </h3>

            <form onSubmit={handleVerify} className="space-y-5">
              {/* Asset Selection */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Select Asset to Audit <span className="text-rose-500">*</span>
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
                  <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl p-3.5">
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
                  {/* Status Selection */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Audit Verification Status <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["Verified", "Discrepancy", "Missing"] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setVerificationStatus(status)}
                          className={`border rounded-lg p-2.5 text-sm font-bold transition-all ${
                            verificationStatus === status
                              ? status === "Verified"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : status === "Discrepancy"
                                ? "bg-amber-500 text-white border-amber-500"
                                : "bg-rose-600 text-white border-rose-600"
                              : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Verified By */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">
                      Auditor / Inspector Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Jane Smith (Senior Auditor)"
                      value={verifiedBy}
                      onChange={(e) => setVerifiedBy(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                    />
                  </div>

                  {/* Remarks */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Audit Findings / Observations</label>
                    <textarea
                      rows={3}
                      placeholder="Describe the physical condition, serial matches, or discrepancy details..."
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
                {submitting ? "Submitting Log..." : "Log Verification Audit"}
              </button>
            </form>
          </Card>
        </div>

        {/* Audit Instructions Sidebar */}
        <div>
          <Card className="p-6 bg-slate-50 border border-slate-200">
            <h4 className="text-md font-bold text-slate-800 mb-3 flex items-center gap-1.5 border-b pb-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              Auditing Standards
            </h4>
            <div className="space-y-3.5 text-sm text-slate-600">
              <p>
                <strong>Verified:</strong> Asset is present in physical count, has correct matching labels, and is active.
              </p>
              <p>
                <strong>Discrepancy:</strong> Asset count mismatch or serial label discrepancy. Marked for inspection review.
              </p>
              <p>
                <strong>Missing:</strong> Asset not found in scheduled location. Triggers immediate security trace flags in dashboard registry.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
