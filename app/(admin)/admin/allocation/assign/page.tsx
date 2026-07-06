"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { UserCheck, ShieldCheck, Search, Info } from "lucide-react";

type SimpleAsset = {
  id: string;
  name: string;
  category: string;
  type: string;
  status: string;
  quantity: number;
};

export default function AssignAssetPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<SimpleAsset | null>(null);

  // Form Fields
  const [allocType, setAllocType] = useState<"employee" | "department" | "location">("employee");
  const [assigneeName, setAssigneeName] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  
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

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) {
      setActionMessage({ type: "error", text: "Please select an asset first." });
      return;
    }
    if (!assigneeName) {
      setActionMessage({ type: "error", text: "Please specify who this is assigned to." });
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
      const res = await fetch(`${backendBase}/assets/${encodeURIComponent(selectedAsset.id)}/allocate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          type: allocType,
          assigneeName,
          assigneeId,
          quantity,
          notes,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to allocate asset");
      }

      setActionMessage({
        type: "success",
        text: `Allocated ${quantity}x ${selectedAsset.name} to ${assigneeName} successfully.`,
      });

      // Clear Form
      setAssigneeName("");
      setAssigneeId("");
      setQuantity(1);
      setNotes("");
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
      setActionMessage({ type: "error", text: err.message || "Failed to process allocation." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Assign Asset"
        subtitle="Allocate physical assets to staff members, departments, or locations"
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
        {/* Form Container */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2">
              <UserCheck className="h-5 w-5 text-[#00133c]" />
              New Allocation Details
            </h3>

            <form onSubmit={handleAllocate} className="space-y-5">
              {/* Asset Selection */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Select Asset to Allocate <span className="text-rose-500">*</span>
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

              {/* Allocation Type */}
              <div className="grid grid-cols-3 gap-2">
                {(["employee", "department", "location"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setAllocType(type);
                      setAssigneeName("");
                      setAssigneeId("");
                    }}
                    className={`border rounded-lg p-2.5 text-sm font-bold capitalize transition-all ${
                      allocType === type
                        ? "bg-[#00133c] text-white border-[#00133c]"
                        : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {/* Assignee details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {allocType === "employee"
                      ? "Employee Name"
                      : allocType === "department"
                      ? "Department Name"
                      : "Location Room/Floor"}{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      allocType === "employee"
                        ? "e.g., John Doe"
                        : allocType === "department"
                        ? "e.g., Finance & Accounts"
                        : "e.g., Room 102, 1st Floor"
                    }
                    value={assigneeName}
                    onChange={(e) => setAssigneeName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {allocType === "employee" ? "Employee ID (Optional)" : "Ref Code/ID (Optional)"}
                  </label>
                  <input
                    type="text"
                    placeholder={allocType === "employee" ? "e.g., EMP-103" : "e.g., CODE-99"}
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                  />
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Quantity to Allocate <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Remarks / Notes</label>
                <textarea
                  rows={3}
                  placeholder="Any additional remarks..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedAsset}
                className="w-full rounded-lg bg-[#00133c] py-2.5 text-sm font-bold text-white hover:bg-opacity-90 disabled:opacity-50 transition-colors"
              >
                {submitting ? "Allocating..." : "Allocate Asset"}
              </button>
            </form>
          </Card>
        </div>

        {/* Info Sidebar */}
        <div>
          <Card className="p-6 bg-slate-50 border border-slate-200">
            <h4 className="text-md font-bold text-slate-800 mb-3 flex items-center gap-1.5 border-b pb-2">
              <Info className="h-5 w-5 text-blue-600" />
              Allocation Policy
            </h4>
            <div className="space-y-3.5 text-sm text-slate-600">
              <p>
                <strong>Employee:</strong> Assigns the physical custody to an individual worker. Recommended for laptops, tools, and personal safety equipment.
              </p>
              <p>
                <strong>Department:</strong> Assigns the asset scope to a specific team unit. Recommended for shared equipment, office screens, or utility modules.
              </p>
              <p>
                <strong>Location:</strong> Assigns the asset to a specific room, warehouse chamber, or zone. Recommended for fixed furniture or air conditioners.
              </p>
              <div className="border-t border-slate-200 pt-3 flex gap-2 items-start mt-2">
                <ShieldCheck className="h-5 w-5 text-[#00133c] shrink-0 mt-0.5" />
                <span className="text-xs text-slate-500 font-medium">
                  All active allocations are tracked directly in the asset registry audit history trail.
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
