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
    suggestedAssets?: { name: string; currentQuantity: number; recommendedAdd: number; reason: string }[];
    suggestedInventory?: { name: string; currentQuantity: number; recommendedAdd: number; reason: string }[];
    suggestionsSummary?: string;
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
    const [notification, setNotification] = useState<{ show: boolean; title: string; message: string; type: 'success' | 'error' }>({
        show: false,
        title: '',
        message: '',
        type: 'success'
    });

    const fetchIndex = async () => {
        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const token = localStorage.getItem("token");
            const headers = {
                "ngrok-skip-browser-warning": "true",
                "Authorization": `Bearer ${token}`
            };
            const [indexRes, historyRes] = await Promise.all([
                fetch(`${base}/emergency/index`, { headers }),
                fetch(`${base}/emergency/history`, { headers })
            ]);

            if (indexRes.ok) setIndexData(await indexRes.json());
            if (historyRes.ok) setHistory(await historyRes.json());
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const [confirmDelete, setConfirmDelete] = useState<{ show: boolean; id: string | null }>({ show: false, id: null });

    const handleDelete = (id: string) => {
        setConfirmDelete({ show: true, id });
    };

    const confirmDeleteAction = async () => {
        if (!confirmDelete.id) return;

        const id = confirmDelete.id;
        setConfirmDelete({ show: false, id: null }); // Close modal

        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const res = await fetch(`${base}/emergency/${id}`, {
                method: "DELETE",
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                }
            });
            if (res.ok) {
                setNotification({
                    show: true,
                    title: "Update Deleted",
                    message: "The update has been successfully deleted and the index reverted.",
                    type: "success"
                });
                fetchIndex();
            } else {
                setNotification({
                    show: true,
                    title: "Delete Failed",
                    message: "Failed to delete the update. Please try again.",
                    type: "error"
                });
            }
        } catch (e) {
            console.error(e);
            setNotification({
                show: true,
                title: "Error",
                message: "An unexpected error occurred while deleting.",
                type: "error"
            });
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
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                } // No Content-Type, fetch handles multipart
            });
            if (res.ok) {
                setNotification({
                    show: true,
                    title: "Analysis Complete",
                    message: "The document has been successfully analyzed. The Emergency Index and suggestions have been updated based on the new data.",
                    type: "success"
                });
                fetchIndex();
            } else {
                setNotification({
                    show: true,
                    title: "Upload Failed",
                    message: "Failed to upload and analyze the document. Please try again.",
                    type: "error"
                });
            }
        } catch (err) {
            console.error(err);
            setNotification({
                show: true,
                title: "Error",
                message: "An unexpected error occurred during the upload process.",
                type: "error"
            });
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
                <div className="space-y-6">
                    {/* Score Explanation Banner */}
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                            <Shield size={20} />
                        </div>
                        <div>
                            <h3 className="font-semibold text-blue-900 text-sm">How is the Readiness Score Calculated?</h3>
                            <div className="text-sm text-blue-700 mt-1 leading-relaxed">
                                <p>The <strong>Emergency Preparedness Index (0-100)</strong> provides a real-time assessment of your readiness capabilities based on the evidence found in your uploaded documents.</p>
                                <div className="mt-2">
                                    <strong>How it works:</strong>
                                    <ul className="list-disc list-inside mt-1 ml-1">
                                        <li><strong>Upload Reports:</strong> Submit your latest inventory, staffing, or audit reports.</li>
                                        <li><strong>AI Analysis:</strong> Our advanced system extracts key insights and validates readiness status.</li>
                                        <li><strong>Dynamic Scoring:</strong> The score updates automatically as new evidence is verified.</li>
                                        <li><strong>Gap Identification:</strong> Critical shortages or risks are highlighted for immediate action.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>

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
                </div>
            )}

            {/* Suggestions & Summary Section (New) */}
            {indexData && (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 leading-relaxed">
                    {/* Suggested Assets */}
                    {indexData.suggestedAssets && indexData.suggestedAssets.length > 0 && (
                        <div className="bg-amber-50 rounded-xl border border-amber-200 p-6">
                            <h4 className="font-bold text-amber-800 mb-3 flex items-center gap-2">
                                <span className="p-1 bg-amber-200 rounded text-amber-900">🚜</span> Suggested Assets
                            </h4>
                            <div className="space-y-3">
                                {indexData.suggestedAssets.map((asset: any, i) => (
                                    typeof asset === 'string' ? (
                                        <div key={i} className="bg-white p-3 rounded-lg border border-amber-100 shadow-sm text-sm text-amber-900">
                                            • {asset}
                                        </div>
                                    ) : (
                                        <div key={i} className="bg-white p-3 rounded-lg border border-amber-100 shadow-sm text-sm">
                                            <div className="flex justify-between font-semibold text-amber-900">
                                                <span>{asset.name}</span>
                                                <span className="text-amber-600">+{asset.recommendedAdd}</span>
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1 flex gap-2">
                                                <span>Current: {asset.currentQuantity}</span>
                                                <span>•</span>
                                                <span className="italic">{asset.reason}</span>
                                            </div>
                                        </div>
                                    )
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Suggested Inventory */}
                    {indexData.suggestedInventory && indexData.suggestedInventory.length > 0 && (
                        <div className="bg-cyan-50 rounded-xl border border-cyan-200 p-6">
                            <h4 className="font-bold text-cyan-800 mb-3 flex items-center gap-2">
                                <span className="p-1 bg-cyan-200 rounded text-cyan-900">📦</span> Suggested Inventory
                            </h4>
                            <div className="space-y-3">
                                {indexData.suggestedInventory.map((item: any, i) => (
                                    typeof item === 'string' ? (
                                        <div key={i} className="bg-white p-3 rounded-lg border border-cyan-100 shadow-sm text-sm text-cyan-900">
                                            • {item}
                                        </div>
                                    ) : (
                                        <div key={i} className="bg-white p-3 rounded-lg border border-cyan-100 shadow-sm text-sm">
                                            <div className="flex justify-between font-semibold text-cyan-900">
                                                <span>{item.name}</span>
                                                <span className="text-cyan-600">+{item.recommendedAdd}</span>
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1 flex gap-2">
                                                <span>Current: {item.currentQuantity}</span>
                                                <span>•</span>
                                                <span className="italic">{item.reason}</span>
                                            </div>
                                        </div>
                                    )
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Overall Summary */}
                    {indexData.suggestionsSummary && (
                        <div className="md:col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-6">
                            <h4 className="font-bold text-slate-800 mb-2">📋 Overall Strategy Summary</h4>
                            <p className="text-slate-700 text-sm leading-relaxed">
                                {indexData.suggestionsSummary}
                            </p>
                        </div>
                    )}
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
                                <th className="px-6 py-3">Key Suggestions</th>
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
                                        <td className="px-6 py-4 text-slate-600 text-xs max-w-xs">
                                            {((item.suggestedAssets?.length || 0) + (item.suggestedInventory?.length || 0)) > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {[...(item.suggestedAssets || []), ...(item.suggestedInventory || [])].slice(0, 2).map((s: any, idx) => (
                                                        typeof s === 'string' ? (
                                                            <span key={idx} className="bg-slate-100 px-2 py-1 rounded border border-slate-200 truncate max-w-[120px]" title={s}>
                                                                {s}
                                                            </span>
                                                        ) : (
                                                            <span key={idx} className="bg-slate-100 px-2 py-1 rounded border border-slate-200 truncate max-w-[120px]" title={`${s.name}: +${s.recommendedAdd}`}>
                                                                {s.name} <span className="text-slate-400">+{s.recommendedAdd}</span>
                                                            </span>
                                                        )
                                                    ))}
                                                    {((item.suggestedAssets?.length || 0) + (item.suggestedInventory?.length || 0)) > 2 && (
                                                        <span className="text-slate-400 px-1 py-1">
                                                            +{((item.suggestedAssets?.length || 0) + (item.suggestedInventory?.length || 0)) - 2}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-slate-400">-</span>
                                            )}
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
            {/* Notification Modal */}
            {notification.show && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                        <div className={`mb-4 flex items-center gap-3 ${notification.type === 'success' ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {notification.type === 'success' ? <CheckCircle size={32} /> : <AlertTriangle size={32} />}
                            <h3 className="text-xl font-bold">{notification.title}</h3>
                        </div>
                        <p className="text-slate-600 mb-6 leading-relaxed">{notification.message}</p>
                        <button
                            onClick={() => setNotification(prev => ({ ...prev, show: false }))}
                            className={`w-full py-2.5 rounded-lg font-medium text-white transition-colors ${notification.type === 'success'
                                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200 shadow-lg'
                                : 'bg-rose-600 hover:bg-rose-700 shadow-rose-200 shadow-lg'
                                }`}
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}
            {/* Confirmation Modal */}
            {confirmDelete.show && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                        <div className="mb-4 flex items-center gap-3 text-rose-600">
                            <AlertTriangle size={32} />
                            <h3 className="text-xl font-bold">Confirm Deletion</h3>
                        </div>
                        <p className="text-slate-600 mb-6 leading-relaxed">
                            Are you sure? Deleting this update will revert the preparedness score to the previous state.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmDelete({ show: false, id: null })}
                                className="flex-1 py-2.5 rounded-lg font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteAction}
                                className="flex-1 py-2.5 rounded-lg font-medium text-white bg-rose-600 hover:bg-rose-700 shadow-rose-200 shadow-lg transition-colors"
                            >
                                Yes, Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
