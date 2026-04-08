"use client";

import React, { useEffect, useState, useMemo } from "react";
import ReactECharts from "echarts-for-react";
import * as echarts from "echarts";
import { useRouter } from "next/navigation"; // 1. Import useRouter
import PageHeader from "../../../../components/PageHeader";
import { AlertCircle, TrendingUp, Package, ExternalLink } from "lucide-react";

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
    const router = useRouter(); // 2. Initialize Router
    const [data, setData] = useState<RiskData[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
    const [view, setView] = useState<"map" | "detail">("map");
    const [detailData, setDetailData] = useState<any>(null);
    const [selectedBlock, setSelectedBlock] = useState<any>(null);

    const [inventoryData, setInventoryData] = useState<any[]>([]);
    const [inventoryLoading, setInventoryLoading] = useState(false);
    const [showInventory, setShowInventory] = useState(false);


    const riskSummary = useMemo(() => {
        const summary = {
            critical: 0,
            high: 0,
            medium: 0,
            low: 0,
        };

        detailData?.blocks?.forEach((block: any) => {
            if (block.score >= 75) summary.critical++;
            else if (block.score >= 50) summary.high++;
            else if (block.score >= 30) summary.medium++;
            else summary.low++;
        });

        return summary;
    }, [detailData]);



    const fetchInventoryForLocation = async (blockName: string, districtName: string) => {
        setInventoryLoading(true);
        setShowInventory(true);

        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

            let url = `${base}/inventory/warehouse?`;

            const params = new URLSearchParams();

            if (blockName) params.append("block", blockName);
            if (districtName) params.append("district", districtName);

            url = url + params.toString();

            const res = await fetch(url, {
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`,
                },
            });

            const json = await res.json();

            setInventoryData(json || []);

        } catch (err) {
            console.error("Failed to load inventory", err);
            setInventoryData([]);
        } finally {
            setInventoryLoading(false);
        }
    };


    // Register Map
    useEffect(() => {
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
                const res = await fetch(`${base}/analytics/risk-forecast`, {
                    headers: {
                        "ngrok-skip-browser-warning": "true",
                        "Authorization": `Bearer ${localStorage.getItem("token")}`,
                    },
                });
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
        if (!district) return;
        setLoading(true);
        try {
            const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
            const res = await fetch(`${base}/analytics/risk-forecast/${district}`, {
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`,
                },
            });
            if (!res.ok) {
                setLoading(false);
                return;
            }
            const json = await res.json();
            setDetailData(json);
            setView("detail");
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // 3. Helper function to handle navigation with Query Params
    const navigateToInventory = (blockName: string, districtName: string) => {
        // Encode parameters to handle spaces
        const params = new URLSearchParams();
        if (blockName) params.set("block", blockName);
        if (districtName) params.set("district", districtName);

        // Navigate to the inventory page with the filter
        router.push(`/admin/inventory/warehouse-inventory?${params.toString()}`);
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
                    color: ["#22c55e", "#f59e0b", "#ef4444"]
                }
            },
            series: [
                {
                    name: "Risk Score",
                    type: "map",
                    map: "OSMCL_ODISHA",
                    roam: true,
                    label: {
                        show: true,
                        color: "#1e293b",
                        fontSize: 10,
                        fontWeight: "bold"
                    },
                    emphasis: {
                        label: { show: true, color: "#000", fontSize: 11 },
                        itemStyle: { areaColor: "#fde047" }
                    },
                    select: { itemStyle: { areaColor: "#fde047" } },
                    data: data.map((d: any) => ({ name: d.name, value: d.score }))
                }
            ]
        };
    }, [data]);

    const displayedDistrict = selectedDistrict
        ? data.find((d: any) => d.name === selectedDistrict)
        : data.sort((a: any, b: any) => b.score - a.score)[0];

    const onChartClick = (params: any) => {
        if (!params.name) return;
        setSelectedDistrict(params.name);
        fetchDistrictDetails(params.name);
    };

    const filteredBlocks = useMemo(() => {
        if (!detailData?.blocks) return [];

        // 👇 agar block select nahi hai → sirf district ke blocks
        if (!selectedBlock) {
            return detailData.blocks;
        }

        // 👇 agar block select hai → sirf wahi block
        return detailData.blocks.filter(
            (block: any) => block.name === selectedBlock.name
        );
    }, [detailData, selectedBlock]);



    return (
        <div className="space-y-6">
            <div
                onClickCapture={(e) => {
                    const target = e.target as HTMLElement;
                    // Only intercept the click if we are in "detail" view to go back to the map
                    if (view === "detail" && (target.closest('a') || target.closest('button'))) {
                        e.preventDefault();
                        e.stopPropagation();
                        setView("map");
                        setSelectedDistrict(null);
                    }
                    // If view is "map", the default backHref="/admin/dashboard" will work normally
                }}
            >
                <PageHeader
                    title={view === "detail" ? "District Ranking" : "Risk Forecasting"}
                    subtitle={view === "map" ? "AI-driven analysis of Supply Chain Risks across Odisha" : undefined}

                    /* If view is "detail", use dummy "#" so the interceptor above handles it.
                       If view is "map", use the real dashboard link.
                    */
                    backHref={view === "detail" ? "#" : "/admin/dashboard"}

                    actions={
                        <div className="flex gap-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    window.location.reload();
                                }}
                                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
                            >
                                Refresh Analysis
                            </button>
                        </div>
                    }
                />
            </div>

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

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4">

                            {/* Critical */}
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                                <h3 className="text-red-600 font-semibold">Critical Risk</h3>
                                <div className="text-2xl font-bold text-red-700 mt-1">
                                    {riskSummary.critical}
                                </div>
                                <p className="text-xs text-red-600 mt-1">
                                    Score ≥ 75
                                </p>
                            </div>

                            {/* High */}
                            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                                <h3 className="text-orange-600 font-semibold">High Risk</h3>
                                <div className="text-2xl font-bold text-orange-700 mt-1">
                                    {riskSummary.high}
                                </div>
                                <p className="text-xs text-orange-600 mt-1">
                                    50 ≤ Score &lt; 75
                                </p>
                            </div>

                            {/* Medium */}
                            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                                <h3 className="text-yellow-600 font-semibold">Medium Risk</h3>
                                <div className="text-2xl font-bold text-yellow-700 mt-1">
                                    {riskSummary.medium}
                                </div>
                                <p className="text-xs text-yellow-600 mt-1">
                                    30 ≤ Score &lt; 50
                                </p>
                            </div>

                            {/* Low */}
                            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                                <h3 className="text-green-600 font-semibold">Low Risk</h3>
                                <div className="text-2xl font-bold text-green-700 mt-1">
                                    {riskSummary.low}
                                </div>
                                <p className="text-xs text-green-600 mt-1">
                                    Score &lt; 30
                                </p>
                            </div>

                        </div>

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

                        <div className="flex items-center gap-3 mb-4">
                            <label className="text-sm font-semibold text-slate-600 ml-6">
                                Select Block:
                            </label>

                            <select
                                value={selectedBlock?.name || ""}
                                onChange={(e) => {
                                    const value = e.target.value;

                                    if (!value) {
                                        setSelectedBlock(null); // All blocks
                                        return;
                                    }

                                    const blk = detailData.blocks.find(
                                        (b: any) => b.name === value
                                    );

                                    setSelectedBlock(blk || null);
                                }}
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            >
                                <option value="">All Blocks</option>

                                {detailData.blocks.map((block: any) => (
                                    <option key={block.name} value={block.name}>
                                        {block.name}
                                    </option>
                                ))}
                            </select>


                            {selectedBlock && (
                                <button
                                    onClick={() => setSelectedBlock(null)}
                                    className="text-xs text-blue-600 hover:underline"
                                >
                                    Clear
                                </button>

                            )}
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
                                    {filteredBlocks.map((block: any, i: number) => (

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
                                                                <span className={`w-1.5 h-1.5 rounded-full ${fac.type === 'CHC' ? 'bg-blue-400' : 'bg-purple-400'}`} />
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
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => {
                                                            setSelectedBlock(block);
                                                        }}

                                                        className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 rounded-lg border border-slate-200"
                                                    >
                                                        Details
                                                    </button>
                                                    {/* 4. Navigate to Inventory from List */}

                                                </div>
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

                    {showInventory && (
                        <div className="bg-white rounded-xl border border-slate-200 p-4 mt-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-bold text-slate-800">
                                    Inventory Items for {selectedBlock?.name}
                                </h3>

                                <button
                                    onClick={() => setShowInventory(false)}
                                    className="px-3 py-1 text-sm bg-red-50 text-red-600 rounded"
                                >
                                    Close
                                </button>
                            </div>

                            {inventoryLoading ? (
                                <p className="text-sm text-slate-500">Loading inventory...</p>
                            ) : inventoryData.length === 0 ? (
                                <p className="text-sm text-slate-500">No inventory data found for this location</p>
                            ) : (
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-50 text-slate-600">
                                            <th className="px-4 py-2 text-left">Item Name</th>
                                            <th className="px-4 py-2">Quantity</th>
                                            <th className="px-4 py-2">Expiry Date</th>
                                            <th className="px-4 py-2">Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {inventoryData.map((item: any, index: number) => (
                                            <tr key={index} className="border-t">
                                                <td className="px-4 py-2">{item.itemName}</td>
                                                <td className="px-4 py-2 text-center">{item.quantity}</td>
                                                <td className="px-4 py-2 text-center">{item.expiryDate}</td>
                                                <td className="px-4 py-2 text-center">{item.status}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    )}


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

                            <div className="flex items-center gap-2">
                                {/* View All Blocks */}


                                {/* Close Modal */}
                                <button
                                    onClick={() => setSelectedBlock(null)}
                                    className="p-2 hover:bg-slate-200 rounded-full"
                                >
                                    <span className="text-xl font-bold text-slate-500">×</span>
                                </button>
                            </div>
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

                        {/* 5. Navigate to Inventory from Modal */}
                        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}