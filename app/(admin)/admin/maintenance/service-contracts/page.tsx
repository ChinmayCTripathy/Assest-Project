"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { FileText, Plus, Landmark, ShieldCheck } from "lucide-react";

type ServiceContract = {
  id: string;
  title: string;
  rfpFileName: string;
  status?: string;
  createdAt: string;
  requirements?: any[];
  bids?: any[];
  evaluation?: any;
};

export default function ServiceContractsPage() {
  const [contracts, setContracts] = useState<ServiceContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  const fetchContracts = async () => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/contracts`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load service contracts");
      const data = await res.json();
      setContracts(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();
  }, [backendBase]);

  const handleAddContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/contracts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title,
          rfpText: "Manual entry contract details.",
          requirements: []
        })
      });

      if (!res.ok) throw new Error("Failed to create contract");

      setTitle("");
      setShowAddModal(false);
      fetchContracts();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Service Contracts & AMCs"
        subtitle="Manage vendor service agreements, bid evaluations, and procurement SLA compliance"
      />

      <div className="flex justify-between items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-sm text-slate-500 font-semibold">
          Active Contracts: {contracts.length}
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#00133c] px-4 py-2 text-sm font-bold text-white hover:bg-opacity-90 transition"
        >
          <Plus className="h-4 w-4" />
          Add Contract Agreement
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
          </div>
        ) : contracts.length === 0 ? (
          <Card className="col-span-full p-12 text-center text-slate-400">
            No service contract agreements registered.
          </Card>
        ) : (
          contracts.map((c) => (
            <Card key={c.id} className="p-5 border border-slate-200 hover:shadow-md transition bg-white flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 mb-4">
                  <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800 truncate" title={c.title}>
                      {c.title}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">SLA Agreement</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-slate-600 mb-4">
                  <div className="flex justify-between">
                    <span className="font-semibold">Contract ID:</span>
                    <span className="font-mono">{c.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">Uploaded File:</span>
                    <span className="text-slate-500 truncate max-w-[150px]">{c.rfpFileName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">Bids Count:</span>
                    <span>{c.bids?.length || 0} bidders</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <Badge
                  label="Active"
                  tone="success"
                />
                <span className="text-[10px] text-slate-400 font-semibold">
                  {new Date(c.createdAt).toLocaleDateString()}
                </span>
              </div>
            </Card>
          ))
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">
              New Service Contract
            </h3>
            <form onSubmit={handleAddContract} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Agreement Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Annual Maintenance for IT Printers"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-bold text-white hover:bg-opacity-90 disabled:opacity-50"
                >
                  {submitting ? "Adding..." : "Add Contract"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
