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
    const [indexData, setIndexData] = useState<EmergencyIndex | null>(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);

    const fetchIndex = async () => {
        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const res = await fetch(`${base}/emergency/index`, { headers: { "ngrok-skip-browser-warning": "true" } });
            if (res.ok) {
                setIndexData(await res.json());
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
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
                            accept=".pdf,.txt,.docx,.csv"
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
        </div>
    );
}
