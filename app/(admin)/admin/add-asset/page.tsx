"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";

export default function AddAssetPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", type: "", category: "", location: "", status: "Active", value: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userMeta] = useState(() => {
    if (typeof window === "undefined") return { level: "state", district: "", block: "", email: "" } as any;
    return {
      level: (sessionStorage.getItem("userLevel") as any) || "state",
      district: sessionStorage.getItem("userDistrict") || "",
      block: sessionStorage.getItem("userBlock") || "",
      email: sessionStorage.getItem("userEmail") || "",
    };
  });

  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${base}/api/assets/admin-list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userMeta.email ? { "x-user-email": userMeta.email } : {}),
          ...(userMeta.level ? { "x-user-level": userMeta.level } : {}),
          ...(userMeta.district ? { "x-user-district": userMeta.district } : {}),
          ...(userMeta.block ? { "x-user-block": userMeta.block } : {}),
        },
        body: JSON.stringify({ ...form, level: userMeta.level, district: userMeta.district, block: userMeta.block }),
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
    </div>
  );
}
