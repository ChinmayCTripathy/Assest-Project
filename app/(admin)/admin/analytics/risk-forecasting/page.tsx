"use client";

import React, { useEffect, useState, useMemo } from "react";
import ReactECharts from "echarts-for-react";
import * as echarts from "echarts";
import PageHeader from "../../../../components/PageHeader";
import { AlertCircle, ArrowUpRight, CloudRain, Newspaper, Thermometer, TrendingUp } from "lucide-react";

// Load Map Data
import odishaMap from "../../../../../public/maps/odisha_districts.json";

interface RiskData {
    name: string;
    score: number;
    level: string;
    factors: string[];
    actions: string[];
}

export default function RiskForecastingPage() {
    const [data, setData] = useState<RiskData[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
    const [view, setView] = useState<"map" | "detail">("map");
    const [detailData, setDetailData] = useState<any>(null);

    // Register Map
    useEffect(() => {
        echarts.registerMap("OSMCL_ODISHA", odishaMap as any);
    }, []);

    useEffect(() => {
        const fetchRisk = async () => {
            try {
                const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
                const res = await fetch(`${base}/analytics/risk-forecast`, { headers: { "ngrok-skip-browser-warning": "true" } });
                const raw = await res.json();
                setData(raw);
            } catch (err) {
                console.error("Failed to load risk forecast", err);
            } finally {
                setLoading(false);
            }
        };
        fetchRisk();
    }, []);

    const fetchDistrictDetails = async (district: string) => {
        if (!district) {
            console.error("Fetch aborted: No district provided");
            return;
        }
        setLoading(true);
        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const res = await fetch(`${base}/analytics/risk-forecast/${district}`, { headers: { "ngrok-skip-browser-warning": "true" } });
            if (!res.ok) {
                const errorData = await res.json();
                console.error("API Error:", errorData);
                alert(`Failed to load details: ${errorData.error || res.statusText}`);
                setLoading(false);
                return;
            }
            const json = await res.json();
            // Validate that we got a detail object, not a list array
            if (Array.isArray(json)) {
                console.error("Received list instead of detail object");
                return;
            }
            setDetailData(json);
            setView("detail");
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const getOption = useMemo(() => {
        return {
            tooltip: {
                trigger: "item",
                formatter: (params: any) => {
                    const districtName = params.name;
                    const riskInfo = data.find((d: any) => d.name === districtName);
                    if (!riskInfo) return `${districtName}: No Data`;
                    return `
            <div class="font-bold text-sm mb-1">${districtName}</div>
            <div class="text-xs">Risk Score: <span class="font-bold ${riskInfo.score > 70 ? 'text-red-500' : 'text-blue-500'}">${riskInfo.score}</span></div>
            <div class="text-xs text-slate-500">${riskInfo.level} Risk</div>
            <div class="text-[10px] text-slate-400 mt-1">Click to drill down</div>
          `;
                },
                backgroundColor: "rgba(255, 255, 255, 0.95)",
                borderColor: "#cbd5e1",
                textStyle: { color: "#1e293b" }
            },
            visualMap: {
                min: 0,
                max: 100,
                left: "left",
                top: "bottom",
                text: ["High Risk", "Low Risk"],
                calculable: true,
                inRange: {
                    color: ["#ecfdf5", "#ffe4e6", "#f43f5e"] // Green to Red
                }
            },
            series: [
                {
                    name: "Risk Score",
                    type: "map",
                    map: "OSMCL_ODISHA",
                    roam: true,
                    emphasis: {
                        label: { show: true },
                        itemStyle: { areaColor: "#fde047" } // Yellow highlight
                    },
                    data: data.map((d: any) => ({ name: d.name, value: d.score })),
                    select: {
                        itemStyle: { areaColor: "#fde047" }
                    }
                }
            ]
        };
    }, [data]);

    const displayedDistrict = selectedDistrict
        ? data.find((d: any) => d.name === selectedDistrict)
        : data.sort((a: any, b: any) => b.score - a.score)[0]; // Default to highest risk

    const onChartClick = (params: any) => {
        if (!params.name) return;
        setSelectedDistrict(params.name);
        fetchDistrictDetails(params.name);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title="Risk Forecasting"
                subtitle="AI-driven analysis of Supply Chain Risks across Odisha"
                actions={
                    <div className="flex gap-2">
                        {view === "detail" && (
                            <button
                                onClick={() => setView("map")}
                                className="px-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-200"
                            >
                                Back to Map
                            </button>
                        )}
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
                        >
                            Refresh Analysis
                        </button>
                    </div>
                }
            />

            {loading ? (
                <div className="h-96 flex items-center justify-center bg-white rounded-xl border border-slate-200">
                    <div className="flex flex-col items-center gap-3">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
                        <p className="text-slate-500 text-sm">Analyzing Risks...</p>
                    </div>
                </div>
            ) : view === "detail" && detailData ? (
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                        <h2 className="text-xl font-bold text-slate-800 mb-4">
                            Block-level Analysis: {detailData.district}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                            {detailData.blocks?.map((block: any, i: number) => (
                                <div key={i} className="p-4 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:shadow-md transition-all">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="font-bold text-slate-700">{block.name.split(" ").slice(1).join(" ")}</span>
                                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${block.level === 'Critical' ? 'bg-red-100 text-red-700' :
                                            block.level === 'High' ? 'bg-orange-100 text-orange-700' :
                                                'bg-emerald-100 text-emerald-700'
                                            }`}>{block.level}</span>
                                    </div>
                                    <div className="text-2xl font-mono font-bold text-slate-800 mb-2">{block.score}</div>
                                    <div className="space-y-1">
                                        {block.facilities.map((fac: any, j: number) => (
                                            <div key={j} className="flex justify-between text-xs text-slate-500">
                                                <span>{fac.name}</span>
                                                <span className={fac.status === 'Critical Stock' ? 'text-red-500 font-bold' : ''}>{fac.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Map Section */}
                    <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm h-[600px] flex flex-col">
                        <h3 className="font-semibold text-slate-800 mb-4 px-2">District Risk Heatmap <span className="text-xs text-slate-400 font-normal ml-2">(Click district for details)</span></h3>
                        <div className="flex-1 min-h-0">
                            <ReactECharts
                                option={getOption}
                                style={{ height: "100%", width: "100%" }}
                                onEvents={{ 'click': onChartClick }}
                            />
                        </div>
                    </div>

                    {/* Details Panel */}
                    <div className="space-y-6">
                        {/* Selected District/Top Risk Card */}
                        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        {selectedDistrict ? "District Analysis" : "Top Critical District"}
                                    </span>
                                    <h2 className="text-2xl font-bold text-slate-900 mt-1">{displayedDistrict?.name || "N/A"}</h2>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-xs font-bold ${(displayedDistrict?.score || 0) > 75 ? "bg-red-100 text-red-700" :
                                    (displayedDistrict?.score || 0) > 40 ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                                    }`}>
                                    Risk Score: {displayedDistrict?.score || 0}/100
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                                        <AlertCircle size={16} /> Key Risk Factors
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {displayedDistrict?.factors?.map((f: string, i: number) => (
                                            <span key={i} className="px-2 py-1 bg-slate-100 border border-slate-200 rounded text-xs text-slate-700">
                                                {f}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                                    <h4 className="text-sm font-semibold text-blue-800 mb-2 flex items-center gap-2">
                                        <TrendingUp size={16} /> Recommended Actions
                                    </h4>
                                    <ul className="space-y-1">
                                        {displayedDistrict?.actions?.map((a: string, i: number) => (
                                            <li key={i} className="text-xs text-blue-700 flex items-start gap-2">
                                                <span className="mt-1 block h-1 w-1 rounded-full bg-blue-500 flex-none" />
                                                {a}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* Other Districts Table */}
                        <div className="bg-white rounded-xl border border-slate-200 p-0 shadow-sm overflow-hidden flex flex-col max-h-[300px]">
                            <div className="p-4 border-b border-slate-100 bg-slate-50">
                                <h3 className="font-semibold text-slate-800 text-sm">District Ranking</h3>
                            </div>
                            <div className="overflow-y-auto flex-1">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-slate-500 bg-slate-50 sticky top-0">
                                        <tr>
                                            <th className="px-4 py-2">District</th>
                                            <th className="px-4 py-2">Risk</th>
                                            <th className="px-4 py-2 text-right">Score</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {data.sort((a: any, b: any) => b.score - a.score).map((d: any) => (
                                            <tr
                                                key={d.name}
                                                className={`hover:bg-slate-50 cursor-pointer ${selectedDistrict === d.name ? "bg-blue-50" : ""}`}
                                                onClick={() => { setSelectedDistrict(d.name); fetchDistrictDetails(d.name); }}
                                            >
                                                <td className="px-4 py-3 font-medium text-slate-700">{d.name}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${d.score > 75 ? "bg-red-100 text-red-700" :
                                                        d.score > 40 ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                                                        }`}>
                                                        {d.level}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono text-slate-600">{d.score}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
