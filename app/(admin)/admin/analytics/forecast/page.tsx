
"use client";

import { useState } from "react";
import { BrainCircuit, Loader2, TrendingUp, AlertCircle, RefreshCcw } from "lucide-react";
import { Card } from "@/app/components/Card";

interface ForecastItem {
    id: string;
    name: string;
    type: "Asset" | "Inventory";
    category: string;
    currentStock: number;
    unit?: string;
    predictedDemand: { month: string; value: number }[];
    rationale: string;
}

export default function DemandForecastPage() {
    const [base, setBase] = useState(process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api");
    const [forecasts, setForecasts] = useState<ForecastItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [generated, setGenerated] = useState(false);

    // Filters
    const [typeFilter, setTypeFilter] = useState<"All" | "Asset" | "Inventory">("All");

    const generateForecast = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${base}/forecast/demand`, {
                headers: { "ngrok-skip-browser-warning": "true" },
            });
            if (!res.ok) throw new Error("Failed to fetch forecast");
            const data = await res.json();
            setForecasts(data);
            setGenerated(true);
        } catch (err: any) {
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    const filteredForecasts = forecasts.filter(
        (f) => typeFilter === "All" || f.type === typeFilter
    );

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <BrainCircuit className="h-8 w-8 text-emerald-600" />
                        Intelligent Demand Forecast
                    </h1>
                    <p className="text-slate-500">
                        AI-powered predictions based on seasonal trends and real-life scenarios (Odisha Context).
                    </p>
                </div>
                <button
                    onClick={generateForecast}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
                    {generated ? "Regenerate Forecast" : "Generate Forecast"}
                </button>
            </div>

            {error && (
                <div className="rounded-lg bg-rose-50 p-4 text-rose-600 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    {error}
                </div>
            )}

            {/* Content */}
            {!generated && !loading && !error && (
                <div className="flex h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-slate-400">
                    <TrendingUp className="mb-2 h-10 w-10 opacity-50" />
                    <p>Click "Generate Forecast" to analyze data and predict demand.</p>
                </div>
            )}

            {loading && (
                <div className="flex h-64 flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
                    <Loader2 className="mb-4 h-10 w-10 animate-spin text-emerald-600" />
                    <p className="text-slate-600">Analyzing assets and seasonal patterns...</p>
                </div>
            )}

            {generated && (
                <div className="space-y-4">
                    {/* Filters */}
                    <div className="flex gap-2">
                        {(["All", "Asset", "Inventory"] as const).map((t) => (
                            <button
                                key={t}
                                onClick={() => setTypeFilter(t)}
                                className={`rounded-full px-4 py-1 text-sm font-medium transition-colors ${typeFilter === t
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                                    }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>

                    <div className="grid gap-4">
                        {filteredForecasts.map((item) => (
                            <Card key={item.id} className="overflow-hidden p-4 transition-all hover:shadow-md">
                                <div className="flex flex-col gap-4 md:flex-row">
                                    {/* Item Details */}
                                    <div className="flex-1">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-semibold text-slate-900">{item.name}</h3>
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold ${item.type === 'Asset' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                                                        {item.type}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-slate-500">{item.category} • Current Stock: {item.currentStock} {item.unit || ''}</p>
                                            </div>
                                        </div>

                                        {/* Rationale */}
                                        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                                            <span className="font-semibold text-emerald-700">AI Insight: </span>
                                            {item.rationale}
                                        </div>
                                    </div>

                                    {/* Prediction Chart (Simple Bars) */}
                                    <div className="flex w-full flex-col gap-2 md:w-64">
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">3-Month Forecast</p>
                                        <div className="flex items-end justify-between gap-2 h-24">
                                            {item.predictedDemand.map((d, i) => (
                                                <div key={i} className="flex flex-col items-center w-full">
                                                    <div className="relative w-full flex-1 flex items-end justify-center">
                                                        <div
                                                            className="w-full rounded-t bg-emerald-500/80 transition-all hover:bg-emerald-600"
                                                            style={{ height: `${Math.min((d.value / (Math.max(...item.predictedDemand.map(v => v.value), 1) * 1.2)) * 100, 100)}%`, minHeight: '4px' }}
                                                        ></div>
                                                        <span className="absolute -top-5 text-xs font-bold text-emerald-700">{d.value}</span>
                                                    </div>
                                                    <span className="mt-1 text-xs text-slate-500 font-medium">{d.month}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
