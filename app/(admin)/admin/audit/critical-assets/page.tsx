"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, Download, FileText, Loader2, ShieldAlert } from "lucide-react";
import PageHeader from "../../../../components/PageHeader";

interface AuditReport {
    summary: string;
    risks: string[];
    recommendations: string[];
    generatedAt: string;
}

export default function CriticalAssetsAuditPage() {
    const [report, setReport] = useState<AuditReport | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
                const token = sessionStorage.getItem("token") || localStorage.getItem("token");

                if (!token) {
                    console.warn("No token found, redirecting...");
                    window.location.href = "/login";
                    return;
                }

                const res = await fetch(`${base}/audit/critical-report`, {
                    headers: {
                        "ngrok-skip-browser-warning": "true",
                        "Authorization": `Bearer ${token}`
                    }
                });

                if (res.status === 401) {
                    window.location.href = "/login";
                    return;
                }

                if (res.ok) {
                    const json = await res.json();
                    setReport(json);
                }
            } catch (err) {
                console.error("Failed to load audit report", err);
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, []);

    const handleDownload = () => {
        window.print();
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <style jsx global>{`
                @media print {
                    aside,
                    header {
                        display: none !important;
                    }
                    main {
                        padding: 0 !important;
                    }
                    body,
                    html {
                        background: #fff !important;
                    }
                    @page {
                        margin: 12mm;
                    }
                    .printable-report {
                        break-inside: auto;
                        page-break-inside: auto;
                        margin-top: 0 !important;
                    }
                    .printable-report > * {
                        page-break-inside: avoid;
                        break-inside: avoid;
                    }
                    .print-grid {
                        page-break-inside: auto;
                        break-inside: auto;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 12px !important;
                    }
                    .print-grid > * {
                        page-break-inside: auto;
                        break-inside: auto;
                    }
                    .print-hide {
                        display: none !important;
                    }
                    * {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                }
            `}</style>
            <PageHeader
                title="Critical Assets Audit"
                subtitle="AI-Generated Independent Audit of Critical Infrastructure"
                actions={
                    <button
                        onClick={handleDownload}
                        disabled={loading || !report}
                        className="print-hide flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
                    >
                        <Download size={16} /> Download Report
                    </button>
                }
            />

            {loading && (
                <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border border-slate-200">
                    <Loader2 className="h-8 w-8 animate-spin text-slate-800 mb-2" />
                    <p className="text-slate-500">Generating Audit Report...</p>
                </div>
            )}

            {!loading && report && (
                <div className="space-y-6 printable-report">
                    {/* Summary Section */}
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden print-section">
                        <div className="absolute top-0 left-0 w-1 h-full bg-slate-900"></div>
                        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <FileText className="text-slate-700" size={20} /> Executive Summary
                        </h2>
                        <p className="text-slate-700 leading-relaxed text-justify">
                            {report.summary}
                        </p>
                        <p className="text-xs text-slate-400 mt-4 text-right">Generated on: {new Date(report.generatedAt).toLocaleString()}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-grid">
                        {/* Risks */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="text-lg font-bold text-rose-700 mb-4 flex items-center gap-2">
                                <ShieldAlert size={20} /> Identified Risks
                            </h3>
                            <ul className="space-y-3">
                                {report.risks.map((risk, i) => (
                                    <li key={i} className="flex items-start gap-3 p-3 bg-rose-50 rounded-lg border border-rose-100">
                                        <span className="flex-none w-5 h-5 rounded-full bg-rose-200 text-rose-700 flex items-center justify-center text-xs font-bold">{i + 1}</span>
                                        <span className="text-sm text-rose-900">{risk}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Recommendations */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="text-lg font-bold text-emerald-700 mb-4 flex items-center gap-2">
                                <CheckCircle size={20} /> Strategic Recommendations
                            </h3>
                            <ul className="space-y-3">
                                {report.recommendations.map((rec, i) => (
                                    <li key={i} className="flex items-start gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                                        <span className="flex-none w-5 h-5 rounded-full bg-emerald-200 text-emerald-700 flex items-center justify-center text-xs font-bold">{i + 1}</span>
                                        <span className="text-sm text-emerald-900">{rec}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
