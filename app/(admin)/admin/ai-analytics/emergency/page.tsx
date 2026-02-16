"use client";

import React, { useEffect, useState } from "react";
import ReactECharts from "echarts-for-react";
import { AlertTriangle, CheckCircle, FileText, Upload, Shield } from "lucide-react";
import PageHeader from "../../../../components/PageHeader";

interface EmergencyIndex {
    score: number;
    level: string;
    readinessFactors: string[];
    gaps: string[];
    recommendations: string[];
    lastUpdated: string;
}

export default function EmergencyPreparednessPage() {
    interface HistoryItem extends EmergencyIndex {
        _id: string;
        sourceFileName?: string;
        analysisReason?: string;
    }

    const [indexData, setIndexData] = useState<EmergencyIndex | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);

    const fetchIndex = async () => {
        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const [indexRes, historyRes] = await Promise.all([
                fetch(`${base}/emergency/index`, { headers: { "ngrok-skip-browser-warning": "true" } }),
                fetch(`${base}/emergency/history`, { headers: { "ngrok-skip-browser-warning": "true" } })
            ]);

            if (indexRes.ok) setIndexData(await indexRes.json());
            if (historyRes.ok) setHistory(await historyRes.json());
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure? Deleting this update will revert the preparedness score to the previous state.")) return;
        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const res = await fetch(`${base}/emergency/${id}`, {
                method: "DELETE",
                headers: { "ngrok-skip-browser-warning": "true" }
            });
            if (res.ok) {
                fetchIndex(); // Refresh both index and history
            } else {
                alert("Failed to delete.");
            }
        } catch (e) {
            console.error(e);
            alert("Error deleting update.");
        }
    };

    useEffect(() => {
        fetchIndex();
    }, []);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.[0]) return;
        setUploading(true);
        const formData = new FormData();
        formData.append("file", e.target.files[0]);

        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const res = await fetch(`${base}/emergency/upload`, {
                method: "POST",
                body: formData,
                headers: { "ngrok-skip-browser-warning": "true" } // No Content-Type, fetch handles multipart
            });
            if (res.ok) {
                alert("Document Analyzed. Index Updated.");
                fetchIndex();
            } else {
                alert("Upload failed.");
            }
        } catch (err) {
            console.error(err);
            alert("Error uploading file.");
        } finally {
            setUploading(false);
        }
    };

    const getGaugeOption = (score: number) => ({
        series: [
            {
                type: 'gauge',
                startAngle: 180,
                endAngle: 0,
                min: 0,
                max: 100,
                splitNumber: 5,
                itemStyle: {
                    color: score < 50 ? '#ef4444' : score < 80 ? '#f59e0b' : '#10b981',
                },
                progress: {
                    show: true,
                    width: 30
                },
                pointer: {
                    show: false
                },
                axisLine: {
                    lineStyle: {
                        width: 30
                    }
                },
                axisTick: { show: false },
                splitLine: { show: false },
                axisLabel: { show: false },
                anchor: { show: false },
                title: { show: false },
                detail: {
                    valueAnimation: true,
                    width: '60%',
                    lineHeight: 40,
                    borderRadius: 8,
                    offsetCenter: [0, '-15%'],
                    fontSize: 40,
                    fontWeight: 'bolder',
                    formatter: '{value}',
                    color: 'inherit'
                },
                data: [{ value: score }]
            }
        ]
    });

    return (
        <div className="space-y-6">
            <PageHeader
                title="Emergency Preparedness Index"
                subtitle="Real-time Readiness Assessment for Odisha State"
                actions={
                    <div className="relative">
                        <input
                            type="file"
                            id="upload-doc"
                            className="hidden"
                            onChange={handleFileUpload}
                            accept=".pdf,.txt,.docx,.xlsx,.jpg,.jpeg,.png,.webp"
                        />
                        <label
                            htmlFor="upload-doc"
                            className={`flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                            {uploading ? <Upload className="animate-bounce" size={16} /> : <FileText size={16} />}
                            {uploading ? "Analyzing..." : "Update with New Data"}
                        </label>
                    </div>
                }
            />

            {loading ? (
                <div className="h-64 flex items-center justify-center bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500">Loading Index...</span>
                </div>
            ) : indexData && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Score Card */}
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
                        <h3 className="font-bold text-slate-700 mb-2">Readiness Score</h3>
                        <div className="w-full h-64">
                            <ReactECharts option={getGaugeOption(indexData.score)} style={{ height: '100%', width: '100%' }} />
                        </div>
                        <div className={`px-4 py-2 rounded-full text-sm font-bold ${indexData.level === 'Critical' ? 'bg-red-100 text-red-700' :
                            indexData.level === 'Low' ? 'bg-orange-100 text-orange-700' :
                                indexData.level === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-green-100 text-green-700'
                            }`}>
                            Status: {indexData.level}
                        </div>
                        <p className="text-xs text-slate-400 mt-4">Last Updated: {new Date(indexData.lastUpdated).toLocaleString()}</p>
                    </div>

                    {/* Factors & Gaps */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Factors */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-emerald-700 mb-4 flex items-center gap-2">
                                <CheckCircle size={20} /> Readiness Factors
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {indexData.readinessFactors.map((f, i) => (
                                    <span key={i} className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium border border-emerald-100">
                                        {f}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Gaps */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-rose-700 mb-4 flex items-center gap-2">
                                <AlertTriangle size={20} /> Critical Gaps
                            </h3>
                            <ul className="space-y-2">
                                {indexData.gaps.map((g, i) => (
                                    <li key={i} className="flex items-start gap-2 text-rose-700 text-sm">
                                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 flex-none" />
                                        {g}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Recommendations */}
                        <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-100">
                            <h3 className="font-bold text-indigo-800 mb-4 flex items-center gap-2">
                                <Shield size={20} /> AI Recommendations
                            </h3>
                            <ul className="space-y-2">
                                {indexData.recommendations.map((r, i) => (
                                    <li key={i} className="text-indigo-900 text-sm font-medium">
                                        • {r}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Recent Updates History */}
            <div className="mt-8">
                <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Updates</h3>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="bg-slate-50 text-left text-slate-500 font-medium border-b border-slate-200">
                                <th className="px-6 py-3">Date</th>
                                <th className="px-6 py-3">Source File</th>
                                <th className="px-6 py-3">Impact Summary</th>
                                <th className="px-6 py-3">Score</th>
                                <th className="px-6 py-3 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {history.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                                        No recent updates found.
                                    </td>
                                </tr>
                            ) : (
                                history.map((item) => (
                                    <tr key={item._id} className="hover:bg-slate-50">
                                        <td className="px-6 py-4 text-slate-600">
                                            {new Date(item.lastUpdated).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 font-medium text-slate-800">
                                            {item.sourceFileName || "Manual Update"}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={item.analysisReason}>
                                            {item.analysisReason || "-"}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${item.level === 'Critical' ? 'bg-red-100 text-red-700' :
                                                item.level === 'Low' ? 'bg-orange-100 text-orange-700' :
                                                    item.level === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                                        'bg-green-100 text-green-700'
                                                }`}>
                                                {item.score} ({item.level})
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => handleDelete(item._id)}
                                                className="text-rose-600 hover:text-rose-800 font-medium text-xs border border-rose-200 hover:bg-rose-50 px-3 py-1.5 rounded transition-colors"
                                            >
                                                Delete & Revert
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
