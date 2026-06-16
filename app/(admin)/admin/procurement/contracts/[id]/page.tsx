"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FileText,
  Plus,
  ArrowLeft,
  ChevronRight,
  Loader2,
  Download,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FileCheck,
  BrainCircuit,
  Info,
  Users,
  Search
} from "lucide-react";

type Requirement = {
  id: string;
  clause: string;
  description: string;
};

type EvaluationResult = {
  requirementId: string;
  passed: boolean;
  pageRef: string;
  sectionRef: string;
  reasoning: string;
};

type Bid = {
  id: string;
  bidderName: string;
  fileName: string;
  evaluationResults: EvaluationResult[];
};

type ContractEvaluation = {
  id: string;
  title: string;
  rfpFileName: string;
  requirements: Requirement[];
  bids: Bid[];
  status: "draft" | "evaluating" | "completed";
  createdAt?: string;
};

export default function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);

  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const [evaluation, setEvaluation] = useState<ContractEvaluation | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Bid form
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [bidderName, setBidderName] = useState("");
  const [bidFile, setBidFile] = useState<File | null>(null);
  
  // Matrix inspection
  const [activeCell, setActiveCell] = useState<{ bidId: string; reqId: string } | null>(null);
  const [error, setError] = useState("");
  
  // Bidder pagination and search
  const [bidderSearch, setBidderSearch] = useState("");
  const [bidderPage, setBidderPage] = useState(0);
  const biddersPerPage = 3;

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

  const loadEvaluation = async () => {
    try {
      const res = await fetch(`${base}/contracts/${id}`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to load contract details");
      const data = await res.json();
      setEvaluation(data);
    } catch (err: any) {
      setError(err.message || "Failed to load evaluation");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvaluation();
  }, []);

  useEffect(() => {
    if (evaluation) {
      const filteredCount = evaluation.bids.filter(b => b.bidderName.toLowerCase().includes(bidderSearch.toLowerCase())).length;
      const totalPages = Math.ceil(filteredCount / biddersPerPage);
      if (bidderPage >= totalPages && totalPages > 0) {
        setBidderPage(totalPages - 1);
      }
    }
  }, [bidderSearch, evaluation, bidderPage]);

  const handleAddBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bidderName) {
      setError("Please enter bidder name.");
      return;
    }
    setError("");
    setActionLoading(true);

    try {
      const formData = new FormData();
      formData.append("bidderName", bidderName);
      if (bidFile) {
        formData.append("bidFile", bidFile);
      }

      const res = await fetch(`${base}/contracts/${id}/bids`, {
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

      if (!res.ok) throw new Error("Failed to add bid");
      const data = await res.json();
      setEvaluation(data);
      
      setBidderName("");
      setBidFile(null);
      setIsBidModalOpen(false);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setActionLoading(false);
    }
  };

  const handleTriggerEvaluation = async () => {
    if (!evaluation || evaluation.bids.length === 0) return;
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`${base}/contracts/${id}/evaluate`, {
        method: "POST",
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Evaluation pipeline failed");
      const data = await res.json();
      setEvaluation(data);
    } catch (err: any) {
      setError(err.message || "Failed to run evaluation");
    } finally {
      setActionLoading(false);
    }
  };

  const downloadReportPDF = () => {
    if (!evaluation) return;
    const doc = new jsPDF();

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Bid Evaluation Matrix & Report", 14, 20);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`RFP Title: ${evaluation.title}`, 14, 28);
    doc.text(`RFP Guidelines File: ${evaluation.rfpFileName}`, 14, 34);
    doc.text(`Generated At: ${new Date().toLocaleString()}`, 14, 40);

    doc.line(14, 44, 196, 44);

    // AutoTable Matrix
    const headers = ["RFP Requirement", ...evaluation.bids.map(b => b.bidderName)];
    const rows = evaluation.requirements.map(req => {
      const row = [req.clause];
      evaluation.bids.forEach(b => {
        const res = b.evaluationResults.find(r => r.requirementId === req.id);
        row.push(res ? (res.passed ? "PASSED" : "FAILED") : "N/A");
      });
      return row;
    });

    autoTable(doc, {
      startY: 48,
      head: [headers],
      body: rows,
      theme: "grid",
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229], textColor: 255 }
    });

    // Detailed Reasoning
    let currentY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Detailed Requirements Compliance Analysis", 14, currentY);
    currentY += 8;

    evaluation.bids.forEach(b => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.text(`Bidder: ${b.bidderName}`, 14, currentY);
      currentY += 6;

      b.evaluationResults.forEach(res => {
        const req = evaluation.requirements.find(r => r.id === res.requirementId);
        if (!req) return;

        if (currentY > 270) {
          doc.addPage();
          currentY = 20;
        }

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.text(`- [${res.passed ? "PASS" : "FAIL"}] ${req.clause}`, 16, currentY);
        currentY += 4.5;

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8.5);
        const splitText = doc.splitTextToSize(`Reasoning: ${res.reasoning} (${res.pageRef}, ${res.sectionRef})`, 175);
        doc.text(splitText, 18, currentY);
        currentY += (splitText.length * 4.5) + 4;
      });
      currentY += 4;
    });

    doc.save(`${evaluation.id}-matrix-report.pdf`);
  };

  const getCellResult = (bid: Bid, reqId: string) => {
    return bid.evaluationResults.find(r => r.requirementId === reqId);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading evaluation matrix details...</p>
      </div>
    );
  }

  if (!evaluation) {
    return (
      <div className="space-y-4">
        <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Back to evaluations
        </button>
        <Card className="p-6 text-center text-slate-500">
          Evaluation details not found.
        </Card>
      </div>
    );
  }

  const activeResult = activeCell
    ? evaluation.bids
        .find(b => b.id === activeCell.bidId)
        ?.evaluationResults.find(r => r.requirementId === activeCell.reqId)
    : null;

  const activeReq = activeCell
    ? evaluation.requirements.find(r => r.id === activeCell.reqId)
    : null;

  const activeBidder = activeCell
    ? evaluation.bids.find(b => b.id === activeCell.bidId)
    : null;

  // Filter and Paginate Bidders for Grid layout
  const filteredBids = evaluation
    ? evaluation.bids.filter(b => b.bidderName.toLowerCase().includes(bidderSearch.toLowerCase()))
    : [];

  const totalBidPages = Math.ceil(filteredBids.length / biddersPerPage);
  const paginatedBids = filteredBids.slice(
    bidderPage * biddersPerPage,
    (bidderPage + 1) * biddersPerPage
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <button
          onClick={() => router.push("/admin/procurement/contracts")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 transition w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Evaluations
        </button>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <PageHeader
            title={evaluation.title}
            subtitle={`Guidelines: ${evaluation.rfpFileName}`}
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setIsBidModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Plus className="h-4 w-4" />
              Upload Bid
            </button>

            {evaluation.bids.length > 0 && evaluation.status !== "completed" && (
              <button
                onClick={handleTriggerEvaluation}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 text-xs font-semibold shadow-sm transition"
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BrainCircuit className="h-4 w-4" />
                )}
                Analyze Bids
              </button>
            )}

            {evaluation.status === "completed" && (
              <button
                onClick={downloadReportPDF}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 text-white px-3 py-2 text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
              >
                <Download className="h-4 w-4" />
                Export Evaluation Report
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-600 shadow-sm">
          {error}
        </div>
      )}

      {/* Grid: Matrix & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Matrix comparison */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-indigo-600" />
                Evaluation Matrix Compliance Grid
              </h3>
              
              {evaluation.bids.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  {/* Search Bidders */}
                  <div className="relative min-w-[180px]">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5">
                      <Search className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={bidderSearch}
                      onChange={(e) => {
                        setBidderSearch(e.target.value);
                        setBidderPage(0);
                      }}
                      placeholder="Search Bidders..."
                      className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-[11px] outline-none focus:border-indigo-500 transition"
                    />
                  </div>

                  {/* Pagination Controls */}
                  {totalBidPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setBidderPage(p => Math.max(0, p - 1))}
                        disabled={bidderPage === 0}
                        className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white text-[10px] font-semibold text-slate-600 transition"
                      >
                        Prev
                      </button>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        Page {bidderPage + 1} of {totalBidPages}
                      </span>
                      <button
                        onClick={() => setBidderPage(p => Math.min(totalBidPages - 1, p + 1))}
                        disabled={bidderPage === totalBidPages - 1}
                        className="px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white text-[10px] font-semibold text-slate-600 transition"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {evaluation.bids.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Users className="h-10 w-10 text-slate-300" />
                <p className="text-xs font-semibold text-slate-600">No bidder responses uploaded yet.</p>
                <p className="text-[11px] text-slate-400 max-w-xs text-center">Click Upload Bid to add a vendor response guideline and start compliance check.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="px-4 py-3">RFP Clauses</th>
                      {paginatedBids.map(b => (
                        <th key={b.id} className="px-4 py-3 text-center">
                          {b.bidderName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {evaluation.requirements.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/30 transition">
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900">{req.clause}</span>
                            <span className="text-[10px] text-slate-400 font-normal mt-0.5 truncate max-w-xs">{req.description}</span>
                          </div>
                        </td>
                        {paginatedBids.map(b => {
                          const res = getCellResult(b, req.id);
                          const isActive = activeCell?.bidId === b.id && activeCell?.reqId === req.id;
                          return (
                            <td
                              key={b.id}
                              onClick={() => {
                                if (res) setActiveCell({ bidId: b.id, reqId: req.id });
                              }}
                              className={`px-4 py-3 text-center cursor-pointer transition ${
                                isActive ? "bg-indigo-50/50" : "hover:bg-slate-50"
                              }`}
                            >
                              {evaluation.status !== "completed" && (!res || b.evaluationResults.length === 0) ? (
                                <span className="text-slate-300 italic font-semibold">Pending Analysis</span>
                              ) : res?.passed ? (
                                <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                                  <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                                  PASS
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 text-rose-600 font-bold bg-rose-50 px-2 py-1 rounded-full border border-rose-100">
                                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                                  FAIL
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Right Panel: Selected Cell Breakdown / AI Audit */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <BrainCircuit className="h-4 w-4 text-indigo-600" />
              AI Compliance Auditor
            </h3>

            {!activeCell ? (
              <div className="text-center py-20 text-slate-400 flex flex-col items-center gap-3">
                <Info className="h-8 w-8 text-slate-300" />
                <p className="text-xs font-semibold text-slate-600">Inspect Compliance Cell</p>
                <p className="text-[10px] text-slate-400 max-w-xs leading-normal">Click on any PASS / FAIL cell in the matrix grid to view reference citations and AI reasoning analysis.</p>
              </div>
            ) : !activeResult ? (
              <div className="text-center py-20 text-slate-400">
                Pending analysis report.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Header info */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bidder Name</label>
                  <span className="text-sm font-bold text-slate-900 block mt-0.5">{activeBidder?.bidderName}</span>
                </div>
                
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Requirement Clause</label>
                  <span className="text-xs font-bold text-indigo-700 block mt-0.5">{activeReq?.clause}</span>
                  <span className="text-xs text-slate-600 font-normal block mt-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">{activeReq?.description}</span>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Audit Verdict</label>
                  <div className="mt-1">
                    {activeResult.passed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-bold bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                        <CheckCircle className="h-4 w-4" /> Compliant (Passed)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-600 font-bold bg-rose-50 px-3 py-1 rounded-full border border-rose-100">
                        <AlertTriangle className="h-4 w-4" /> Non-Compliant (Failed)
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Document Citation Reference</label>
                  <span className="text-xs text-slate-700 font-semibold mt-0.5 block">
                    {activeResult.pageRef} — {activeResult.sectionRef}
                  </span>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">AI Audit Reasoning</label>
                  <p className="text-xs text-slate-700 font-normal leading-relaxed mt-1 bg-indigo-50/15 p-3 rounded-lg border border-indigo-100/30">
                    {activeResult.reasoning}
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Upload Bid Modal */}
      {isBidModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="h-5 w-5 text-indigo-600" />
              Upload Bid Guidelines
            </h2>

            <form onSubmit={handleAddBid} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Bidder/Vendor Name *
                </label>
                <input
                  type="text"
                  required
                  value={bidderName}
                  onChange={(e) => setBidderName(e.target.value)}
                  placeholder="e.g. Apex Medical Vehicles"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Bid Proposal Document (PDF/Text)
                </label>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setBidFile(e.target.files[0]);
                    }
                  }}
                  className="w-full text-xs font-semibold text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBidModalOpen(false)}
                  disabled={actionLoading}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/10"
                >
                  {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Add Bidder
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
