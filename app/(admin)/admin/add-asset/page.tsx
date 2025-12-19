"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";

export default function AddAssetPage() {
  const router = useRouter();
  const [form, setForm] = useState({ assetId: "", name: "", type: "", category: "", location: "", status: "Active", value: "", quantity: 1 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userMeta] = useState(() => {
    if (typeof window === "undefined") return { level: "state", district: "", block: "", email: "" } as any;
    return {
      level: (sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel")) as any || "state",
      district: sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict") || "",
      block: sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock") || "",
      email: sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "",
    };
  });
  const [assignDistrict, setAssignDistrict] = useState("");
  const [assignBlock, setAssignBlock] = useState("");
  const [showScanner, setShowScanner] = useState(false);

  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };
  const backendBase = normalizeBase();

  const districts = ["Khordha", "Cuttack", "Sambalpur"];
  const blocksByDistrict: Record<string, string[]> = {
    Khordha: ["Block A", "Block B", "Block C"],
    Cuttack: ["Block X", "Block Y"],
    Sambalpur: ["Block 1", "Block 2"],
  };

  const effectiveDistrict = userMeta.level === "state" ? assignDistrict : userMeta.district;
  const effectiveBlock = userMeta.level === "block" ? userMeta.block : assignBlock;
  const derivedLevel = effectiveBlock ? "block" : effectiveDistrict ? "district" : "state";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.type.trim() || !form.category.trim() || !form.location.trim()) {
      setError("Asset Name, Type, Category, and Location are required.");
      return;
    }
    if (!form.value.trim()) {
      setError("Asset Value is required.");
      return;
    }
    if (!form.quantity || form.quantity <= 0) {
      setError("Quantity must be at least 1.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${backendBase}/assets/admin-list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(userMeta.email ? { "x-user-email": userMeta.email } : {}),
          ...(userMeta.level ? { "x-user-level": userMeta.level } : {}),
          ...(userMeta.district ? { "x-user-district": userMeta.district } : {}),
          ...(userMeta.block ? { "x-user-block": userMeta.block } : {}),
        },
        body: JSON.stringify({
          ...form,
          id: form.assetId || undefined,
          level: derivedLevel,
          district: effectiveDistrict,
          block: effectiveBlock,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add asset");
      }
      router.push("/admin/asset-list");
    } catch (err: any) {
      setError(err.message || "Failed to add asset");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Add New Asset" subtitle="Register a new asset in the system" backHref="/admin/asset-list" />
      <Card className="p-4">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2 flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[240px]">
                <label className="text-sm font-semibold text-slate-800">Asset ID (optional)</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Scan or enter an Asset ID"
                  value={form.assetId}
                  onChange={(e) => setForm({ ...form, assetId: e.target.value })}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="mt-6 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-[#00133c] hover:bg-slate-50"
              >
                Scan QR
              </button>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Asset Name *</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="e.g., MRI Scanner"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Asset Type *</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="e.g., Medical"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Category *</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="e.g., Diagnostic"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Location *</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="e.g., Radiology - Floor 2"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                required
              />
            </div>
            <div className="md:col-span-2 grid gap-3 md:grid-cols-3">
              <div>
                <label className="text-sm font-semibold text-slate-800">Assign To - District</label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={effectiveDistrict}
                  onChange={(e) => setAssignDistrict(e.target.value)}
                  disabled={userMeta.level !== "state"}
                >
                  {userMeta.level === "state" && <option value="">State (no district)</option>}
                  {(userMeta.level === "state" ? districts : [userMeta.district]).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-800">Assign To - Block</label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={effectiveBlock}
                  onChange={(e) => setAssignBlock(e.target.value)}
                  disabled={userMeta.level === "block"}
                >
                  <option value="">{userMeta.level === "block" ? userMeta.block || "This Block" : "No Block"}</option>
                  {(blocksByDistrict[effectiveDistrict || userMeta.district] || []).map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <div className="text-sm text-slate-600">
                  <p className="font-semibold text-slate-800">Derived Level</p>
                  <p>{derivedLevel}</p>
                </div>
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Status</label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option>Active</option>
                <option>Maintenance</option>
                <option>In Storage</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Value</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="₹0"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Quantity</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) || 1 })}
                required
              />
            </div>
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => router.push("/admin/asset-list")} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? "Saving..." : "Save Asset"}
            </button>
          </div>
        </form>
      </Card>
      {showScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <Card className="w-full max-w-lg p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Scan QR Code</h3>
              <button className="text-sm text-slate-600" onClick={() => setShowScanner(false)}>
                Close
              </button>
            </div>
            <div className="mt-3 flex h-56 items-center justify-center rounded-2xl bg-[#00133c]/90 text-white">
              <p className="text-sm">Scanner placeholder (reuse physical scanner here)</p>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white"
                onClick={() => {
                  const scannedId = `QR-${Date.now()}`;
                  setForm((prev) => ({ ...prev, assetId: scannedId, name: prev.name || "Scanned Asset" }));
                  setShowScanner(false);
                }}
              >
                Simulate Scan
              </button>
              <button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700" onClick={() => setShowScanner(false)}>
                Cancel
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
