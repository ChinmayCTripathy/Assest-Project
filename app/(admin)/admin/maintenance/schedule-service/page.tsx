"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { DateInput } from "@/app/components/DateInput";



export default function ScheduleServicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({
    assetId: searchParams.get("assetId") || "",
    assetName: searchParams.get("assetName") || "",
    date: "",
    priority: "Medium",
    notes: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
  const [allAssets, setAllAssets] = useState<{ id: string; name: string }[]>([]);



  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.assetId.trim() || !form.assetName.trim() || !form.date) {
      setError("Asset ID, Asset Name, and Service Date are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/maintenance/schedule`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(typeof window !== "undefined" && (sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail"))
            ? { "x-user-email": (sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail")) as string }
            : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to schedule service");
      }
      router.push("/admin/maintenance/amc-list");
    } catch (err: any) {
      setError(err.message || "Failed to schedule service");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/assets`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          }
        });
        const assetsRaw = await res.json();
        const list = Array.isArray(assetsRaw) ? assetsRaw : (assetsRaw.data || []);
        // Map assets and type properly
        setAllAssets(
          list.map((a: { id?: string; name?: string; asset_id?: string; asset_name?: string }) => ({
            id: a.id || a.asset_id || "",
            name: a.name || a.asset_name || "",
          }))
        );
      } catch (err) {
        console.error("Failed to fetch assets", err);
      }
    };
    fetchAssets();
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader title="Schedule Maintenance Service" subtitle="Create a maintenance schedule for an asset" backHref="/admin/maintenance/amc-list" />
      <Card className="p-4">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-sm font-semibold text-slate-800">Asset ID *</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="e.g., AST-2025-1234"
                value={form.assetId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setForm({
                    ...form,
                    assetId: newId,
                    assetName: allAssets.find(a => a.id === newId)?.name || "" // Auto-fill Asset Name
                  });
                }}
                required
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Asset Name *</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder="Asset display name"
                value={form.assetName}
                onChange={(e) => setForm({ ...form, assetName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Service Date *</label>
              <div className="mt-1">
                <DateInput value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Priority *</label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-semibold text-slate-800">Notes</label>
              <textarea
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                rows={3}
                placeholder="Add any instructions or details"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => router.back()} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? "Saving..." : "Schedule Service"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
