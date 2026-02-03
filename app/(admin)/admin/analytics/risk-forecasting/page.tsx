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
    const [selectedBlock, setSelectedBlock] = useState<any>(null); // For Drilldown Modal

    // Register Map
    useEffect(() => {
        // Pre-process map data to ensure 'name' property exists for ECharts
        const mapData = JSON.parse(JSON.stringify(odishaMap));
        mapData.features.forEach((feature: any) => {
            feature.properties.name = feature.properties.district_name || feature.properties.dtname;
        });
        echarts.registerMap("OSMCL_ODISHA", mapData);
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
                    color: ["#22c55e", "#f59e0b", "#ef4444"] // Green -> Amber -> Red
                }
            },
            series: [
                {
                    name: "Risk Score",
                    type: "map",
                    map: "OSMCL_ODISHA",
                    roam: true,

                    // ✅ SHOW ALL DISTRICT NAMES
                    label: {
                        show: true,
                        color: "#1e293b",
                        fontSize: 10,
                        fontWeight: "bold"
                    },

                    emphasis: {
                        label: {
                            show: true,
                            color: "#000",
                            fontSize: 11
                        },
                        itemStyle: {
                            areaColor: "#fde047" // Yellow highlight
                        }
                    },

                    select: {
                        itemStyle: { areaColor: "#fde047" }
                    },

                    data: data.map((d: any) => ({
                        name: d.name,
                        value: d.score
                    }))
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
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800">Block-level Analysis</h2>
                                <p className="text-sm text-slate-500">Detailed risk breakdown for {detailData.district} district</p>
                            </div>
                            <div className="flex gap-2">
                                <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-600">
                                    Total Blocks: {detailData.blocks?.length || 0}
                                </span>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase tracking-wider">
                                        <th className="px-6 py-4 font-semibold">Block Name</th>
                                        <th className="px-6 py-4 font-semibold text-center">Risk Score</th>
                                        <th className="px-6 py-4 font-semibold text-center">Risk Level</th>
                                        <th className="px-6 py-4 font-semibold">Key Facilities Status</th>
                                        <th className="px-6 py-4 font-semibold text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {detailData.blocks?.map((block: any, i: number) => (
                                        <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-slate-800">{block.name}</div>
                                                <div className="text-xs text-slate-400 font-mono mt-0.5">ID: blk-{Math.floor(Math.random() * 1000)}</div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="inline-flex flex-col items-center">
                                                    <span className="text-xl font-bold font-mono text-slate-700">{block.score}</span>
                                                    <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                                                        <div
                                                            className={`h-full rounded-full ${block.score > 75 ? 'bg-red-500' :
                                                                block.score > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                                                                }`}
                                                            style={{ width: `${block.score}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${block.level === 'Critical' ? 'bg-red-50 text-red-700 border-red-100' :
                                                    block.level === 'High' ? 'bg-orange-50 text-orange-700 border-orange-100' :
                                                        block.level === 'Medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' :
                                                            'bg-emerald-50 text-emerald-700 border-emerald-100'
                                                    }`}>
                                                    {block.level}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="space-y-1.5">
                                                    {block.facilities.map((fac: any, j: number) => (
                                                        <div key={j} className="flex items-center justify-between text-sm max-w-xs">
                                                            <span className="text-slate-600 flex items-center gap-2">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${fac.type === 'CHC' ? 'bg-blue-400' : 'bg-purple-400'
                                                                    }`} />
                                                                {fac.name}
                                                            </span>
                                                            <span className={`text-xs font-medium ${fac.status.includes('Critical') ? 'text-red-600 bg-red-50 px-1.5 py-0.5 rounded' :
                                                                fac.status.includes('Low') ? 'text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded' :
                                                                    'text-slate-400'
                                                                }`}>
                                                                {fac.status}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => setSelectedBlock(block)}
                                                    className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200"
                                                >
                                                    View Details
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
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

            {selectedBlock && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setSelectedBlock(null)}>
                    <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">{selectedBlock.name} Block</h3>
                                <p className="text-sm text-slate-500">Risk Assessment & Issues List</p>
                            </div>
                            <button onClick={() => setSelectedBlock(null)} className="p-2 hover:bg-slate-200 rounded-full">
                                <span className="text-xl font-bold text-slate-500">×</span>
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="flex-1 p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                                    <div className="text-sm text-slate-500 mb-1">Risk Score</div>
                                    <div className="text-3xl font-bold text-slate-800">{selectedBlock.score}</div>
                                </div>
                                <div className="flex-1 p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                                    <div className="text-sm text-slate-500 mb-1">Risk Level</div>
                                    <div className={`text-lg font-bold ${selectedBlock.level === 'Critical' ? 'text-red-600' :
                                            selectedBlock.level === 'High' ? 'text-orange-600' :
                                                selectedBlock.level === 'Medium' ? 'text-yellow-600' : 'text-emerald-600'
                                        }`}>{selectedBlock.level}</div>
                                </div>
                            </div>

                            <h4 className="font-semibold text-slate-800 mb-3">Facility Status & Issues</h4>
                            <div className="space-y-3">
                                {selectedBlock.facilities?.map((fac: any, idx: number) => (
                                    <div key={idx} className="p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="font-semibold text-slate-900">{fac.name}</div>
                                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${fac.status.includes('Critical') ? 'bg-red-100 text-red-700' :
                                                    fac.status.includes('Low') ? 'bg-amber-100 text-amber-700' :
                                                        fac.status.includes('Maint') ? 'bg-orange-100 text-orange-700' :
                                                            'bg-emerald-100 text-emerald-700'
                                                }`}>
                                                {fac.status}
                                            </span>
                                        </div>
                                        {fac.issues && fac.issues.length > 0 ? (
                                            <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                                                {fac.issues.map((issue: string, i: number) => (
                                                    <li key={i}>{issue}</li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-xs text-slate-400 italic">No critical issues reported.</p>
                                        )}
                                    </div>
                                ))}
                                {(!selectedBlock.facilities || selectedBlock.facilities.length === 0) && (
                                    <p className="text-sm text-slate-500 text-center py-4">No facilities data available for this block.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
