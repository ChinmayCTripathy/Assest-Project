"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import {
  FileText,
  Plus,
  Search,
  ChevronRight,
  Loader2,
  Trash2,
  Calendar,
  Layers,
  FileCheck
} from "lucide-react";

type ContractEvaluation = {
  id: string;
  title: string;
  rfpFileName: string;
  status: "draft" | "evaluating" | "completed";
  requirements: { id: string; clause: string; description: string }[];
  bids: any[];
  createdAt?: string;
};

export default function ContractsPage() {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const [evaluations, setEvaluations] = useState<ContractEvaluation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Creation modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [rfpFile, setRfpFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  
  // Requirements builder
  const [clauseInput, setClauseInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [requirements, setRequirements] = useState<{ id: string; clause: string; description: string }[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const getHeaders = () => {
    const role = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
    return {
      "ngrok-skip-browser-warning": "true",
      ...(role ? { "x-user-role": role } : {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      ...(email ? { "x-user-email": email } : {})
    };
  };

  const handleExtractRequirements = async () => {
    if (!rfpFile) {
      setError("Please select an RFP file to extract requirements.");
      return;
    }
    setError("");
    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append("rfpFile", rfpFile);

      const res = await fetch(`${base}/contracts/extract-requirements`, {
        method: "POST",
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(sessionStorage.getItem("token") || localStorage.getItem("token")
            ? { "Authorization": `Bearer ${sessionStorage.getItem("token") || localStorage.getItem("token")}` }
            : {})
        },
        body: formData
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to extract requirements from RFP");
      }

      const data = await res.json();
      if (data && Array.isArray(data.requirements)) {
        setRequirements(data.requirements);
      }
    } catch (err: any) {
      setError(err.message || "Failed to parse RFP");
    } finally {
      setExtracting(false);
    }
  };

  const loadEvaluations = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${base}/contracts`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to fetch contract evaluations");
      const data = await res.json();
      setEvaluations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvaluations();
  }, []);

  const handleAddRequirement = () => {
    if (clauseInput.trim() && descInput.trim()) {
      const newReq = {
        id: `REQ-${Date.now()}-${requirements.length + 1}`,
        clause: clauseInput.trim(),
        description: descInput.trim()
      };
      setRequirements([...requirements, newReq]);
      setClauseInput("");
      setDescInput("");
    }
  };

  const handleRemoveRequirement = (id: string) => {
    setRequirements(requirements.filter(r => r.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      setError("Please specify an evaluation title.");
      return;
    }
    if (requirements.length === 0) {
      setError("Please add at least one RFP clause requirement.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("requirements", JSON.stringify(requirements));
      if (rfpFile) {
        formData.append("rfpFile", rfpFile);
      }

      const res = await fetch(`${base}/contracts`, {
        method: "POST",
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(sessionStorage.getItem("userRole") || localStorage.getItem("userRole")
            ? { "x-user-role": sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "" }
            : {}),
          ...(sessionStorage.getItem("token") || localStorage.getItem("token")
            ? { "Authorization": `Bearer ${sessionStorage.getItem("token") || localStorage.getItem("token")}` }
            : {}),
          ...(sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail")
            ? { "x-user-email": sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "" }
            : {})
        },
        body: formData
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create evaluation");
      }

      await loadEvaluations();
      // Reset form
      setTitle("");
      setRequirements([]);
      setRfpFile(null);
      setIsModalOpen(false);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredEvals = evaluations.filter(ev =>
    ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ev.rfpFileName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return "neutral";
      case "evaluating":
        return "warning";
      case "completed":
        return "success";
      default:
        return "neutral";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="AI Bid & Contract Evaluation"
          subtitle="Evaluate and cross-verify vendor bids against RFP requirements using advanced AI analysis."
        />
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition"
        >
          <Plus className="h-5 w-5" />
          New Evaluation
        </button>
      </div>

      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-5 w-5 text-slate-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search evaluations by title or RFP..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Evaluation List */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading evaluation matrix logs...</p>
          </div>
        ) : filteredEvals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
            <FileCheck className="h-12 w-12 text-slate-300" />
            <p className="text-sm font-medium">No evaluation records found. Upload an RFP to start.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">RFP Document</th>
                  <th className="px-6 py-4">Requirements</th>
                  <th className="px-6 py-4">Bids Loaded</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date Created</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {filteredEvals.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                          <Layers className="h-4 w-4" />
                        </div>
                        {ev.title}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 max-w-xs truncate">
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                        {ev.rfpFileName}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-medium">
                      {ev.requirements.length} clauses
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-medium">
                      {ev.bids.length} bidders
                    </td>
                    <td className="px-6 py-4">
                      <Badge label={ev.status} tone={getStatusBadge(ev.status)} />
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {ev.createdAt ? new Date(ev.createdAt).toLocaleDateString() : "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/procurement/contracts/${ev.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 transition"
                      >
                        Details
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-xl p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2 shrink-0">
              <FileCheck className="h-5 w-5 text-indigo-600" />
              New Bid/Contract Evaluation
            </h2>

            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm font-medium text-rose-600 shrink-0">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pr-1 flex-1">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Evaluation Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Ambulance Procurement Tender 2026"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              {/* RFP File */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Upload RFP Guidelines (PDF/Word/Text)
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setRfpFile(e.target.files[0]);
                      }
                    }}
                    className="flex-1 text-xs font-semibold text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  {rfpFile && (
                    <button
                      type="button"
                      disabled={extracting}
                      onClick={handleExtractRequirements}
                      className="rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-100 px-3 py-2 transition flex items-center gap-1.5 shrink-0"
                    >
                      {extracting ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Extracting...
                        </>
                      ) : (
                        <>
                          <FileCheck className="h-3.5 w-3.5" />
                          Auto-Extract Requirements
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Requirements Builder */}
              <div className="border-t border-slate-100 pt-3">
                <label className="block text-sm font-bold text-slate-900 mb-2">
                  Define Specific Evaluation Requirements *
                </label>
                
                <div className="space-y-2 mb-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Clause / Section Title
                    </label>
                    <input
                      type="text"
                      value={clauseInput}
                      onChange={(e) => setClauseInput(e.target.value)}
                      placeholder="e.g. Section 3.1.2 - Oxygen Supply System"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Requirement Description
                    </label>
                    <textarea
                      value={descInput}
                      onChange={(e) => setDescInput(e.target.value)}
                      rows={2}
                      placeholder="e.g. Dual-cylinder manifold with automatic changeover..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddRequirement}
                    className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-1.5 rounded-lg transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Clause Requirement
                  </button>
                </div>

                {/* Added Clauses List */}
                {requirements.length > 0 && (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {requirements.map((req) => (
                      <div key={req.id} className="flex items-start justify-between gap-4 p-2 bg-white border border-slate-200 rounded-lg text-xs shadow-sm">
                        <div className="flex-1">
                          <span className="font-bold text-indigo-700 block">{req.clause}</span>
                          <span className="text-slate-600 font-normal">{req.description}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveRequirement(req.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/10 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Processing..." : "Create Evaluation"}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
