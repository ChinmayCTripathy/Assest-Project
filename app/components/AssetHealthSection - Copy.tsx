"use client";

import React, { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle, Clock } from "lucide-react";

interface HealthPrediction {
    assetId: string;
    assetName: string;
    currentHealthScore: number;
    predictedFailureRisk: "Low" | "Medium" | "High" | "Critical";
    failureProbability: number;
    actionWindow: string;
    impactOnDemand: string;
    recommendation: string;
}

export function AssetHealthSection({ base }: { base: string }) {
    const [data, setData] = useState<HealthPrediction[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHealth = async () => {
            try {
                const res = await fetch(`${base}/analytics/asset-health`, {
                    headers: {
                        "ngrok-skip-browser-warning": "true",
                        "Authorization": `Bearer ${localStorage.getItem("token")}`,
                    }
                });
                if (res.ok) {
                    const json = await res.json();
                    setData(json);
                }
            } catch (err) {
                console.error("Failed to load health predictions", err);
            } finally {
                setLoading(false);
            }
        };
        fetchHealth();
    }, [base]);

    if (loading) return (
        <div className="p-6 bg-white rounded-xl border border-slate-200 animate-pulse">
            <div className="h-6 w-48 bg-slate-200 rounded mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-slate-100 rounded-lg"></div>)}
            </div>
        </div>
    );

    if (data.length === 0) return null;

    return (
        <div className="space-y-4 mb-8">
            <div className="flex items-center gap-2">
                <Activity className="text-rose-500 h-5 w-5" />
                <h3 className="text-lg font-bold text-slate-800">Critical Asset Health Predictions (AI)</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.map((item) => (
                    <div key={item.assetId} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3 hover:border-emerald-400 transition-colors">

                        <div className="flex justify-between items-start">
                            <div>
                                <h4 className="font-bold text-slate-800 text-sm line-clamp-1" title={item.assetName}>{item.assetName}</h4>
                                <p className="text-xs text-slate-500">{item.assetId}</p>
                            </div>
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase ${item.predictedFailureRisk === 'Critical' ? 'bg-rose-100 text-rose-700' :
                                item.predictedFailureRisk === 'High' ? 'bg-orange-100 text-orange-700' :
                                    item.predictedFailureRisk === 'Medium' ? 'bg-amber-100 text-amber-700' :
                                        'bg-emerald-100 text-emerald-700'
                                }`}>
                                {item.predictedFailureRisk} Risk
                            </span>
                        </div>

                        {/* Health Score Bar */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                                <span className="text-slate-500">Health Score</span>
                                <span className="font-mono text-slate-700">{item.currentHealthScore}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${item.currentHealthScore < 50 ? 'bg-rose-500' :
                                        item.currentHealthScore < 80 ? 'bg-amber-500' : 'bg-emerald-500'
                                        }`}
                                    style={{ width: `${item.currentHealthScore}%` }}
                                />
                            </div>
                        </div>

                        <div className="bg-slate-50 p-2 rounded border border-slate-100 space-y-2">
                            <div className="flex items-start gap-2">
                                <Clock size={14} className="text-slate-400 mt-0.5 flex-none" />
                                <div>
                                    <p className="text-[10px] uppercase text-slate-400 font-bold">Action Window</p>
                                    <p className="text-xs font-semibold text-slate-700">{item.actionWindow}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <AlertTriangle size={14} className="text-slate-400 mt-0.5 flex-none" />
                                <div>
                                    <p className="text-[10px] uppercase text-slate-400 font-bold">Recommendation</p>
                                    <p className="text-xs text-slate-600 leading-tight">{item.recommendation}</p>
                                </div>
                            </div>
                        </div>

                    </div>
                ))}
            </div>
        </div>
    );
}
