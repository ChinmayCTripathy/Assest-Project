"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { DateInput } from "@/app/components/DateInput";

interface AmcAsset {
  assetId: string;
  asset: string;
  status: string;
  end: string;
}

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

  // Only assets with an active AMC are eligible for scheduling
  const [amcAssets, setAmcAssets] = useState<AmcAsset[]>([]);
  const [loadingAmcAssets, setLoadingAmcAssets] = useState(true);

  useEffect(() => {
    const fetchAmcAssets = async () => {
      try {
        setLoadingAmcAssets(true);
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/maintenance/amc`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          }
        });
        const data = await res.json();
        const list: AmcAsset[] = Array.isArray(data) ? data : [];
        // Only show assets whose AMC status is active or expiring soon (not expired)
        const eligible = list.filter(
          (a) => !a.status?.includes("expired")
        );
        setAmcAssets(eligible);
      } catch (err) {
        console.error("Failed to fetch AMC list", err);
      } finally {
        setLoadingAmcAssets(false);
      }
    };
    fetchAmcAssets();
  }, [backendBase]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.assetId.trim() || !form.assetName.trim() || !form.date) {
      setError("Asset ID, Asset Name, and Service Date are required.");
      return;
    }

    // Client-side AMC check
    const selectedAmc = amcAssets.find((a) => a.assetId === form.assetId);
    if (!selectedAmc) {
      setError("This asset does not have an active AMC contract. Please select an asset with an active AMC.");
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

  return (
    <div className="space-y-4">
      <PageHeader title="Schedule Maintenance Service" subtitle="Create a maintenance schedule for an asset with active AMC" backHref="/admin/maintenance/amc-list" />
      <Card className="p-4">
        {loadingAmcAssets ? (
          <p className="text-sm text-slate-500 py-4">Loading eligible assets...</p>
        ) : amcAssets.length === 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center">
            <p className="text-sm font-semibold text-amber-800">No assets with active AMC contracts found.</p>
            <p className="mt-1 text-xs text-amber-600">A service can only be scheduled for assets that have an active AMC. Please create or renew an AMC contract first.</p>
            <button
              onClick={() => router.push("/admin/maintenance/amc-list")}
              className="mt-3 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition"
            >
              Go to AMC List
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 mb-2">
              <p className="text-xs text-blue-700">
                <span className="font-semibold">Note:</span> Only assets with an active AMC contract are listed below. If your asset is not shown, please ensure its AMC is active.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="text-sm font-semibold text-slate-800">Select Asset *</label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                  value={form.assetId}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    const match = amcAssets.find((a) => a.assetId === selectedId);
                    setForm({
                      ...form,
                      assetId: selectedId,
                      assetName: match?.asset || "",
                    });
                    setError(null);
                  }}
                  required
                >
                  <option value="">-- Select an asset with active AMC --</option>
                  {amcAssets.map((a) => (
                    <option key={a.assetId} value={a.assetId}>
                      {a.asset} ({a.assetId}) — AMC {a.status?.includes("expiring") ? "⚠ Expiring Soon" : "✓ Active"} (until {new Date(a.end).toLocaleDateString("en-IN")})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-800">Asset Name</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                  value={form.assetName}
                  readOnly
                  tabIndex={-1}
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
        )}
      </Card>
    </div>
  );
}
