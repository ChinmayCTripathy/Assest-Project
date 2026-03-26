"use client";

import React, { useEffect, useState, useMemo } from "react";
import ReactECharts from "echarts-for-react";
import * as echarts from "echarts";
import PageHeader from "../../../components/PageHeader";
import { MapPin, Layers, BarChart3, ArrowLeft, ChevronRight } from "lucide-react";

import odishaMap from "../../../../public/maps/odisha_districts.json";

interface DistrictData {
  totalAssets: number;
  totalQuantity: number;
  active: number;
  underMaintenance: number;
  inStorage: number;
  blocks: Record<string, BlockData>;
}

interface BlockData {
  totalAssets: number;
  totalQuantity: number;
  active: number;
  underMaintenance: number;
  inStorage: number;
  assets: { name: string; id: string; quantity: number; active: number; maintenance: number; inStorage: number; category: string; location: string }[];
}

export default function AssetMappingPage() {
  const [distribution, setDistribution] = useState<Record<string, DistrictData>>({});
  const [summary, setSummary] = useState<{ totalUniqueAssets: number; totalQuantity: number; active: number; underMaintenance: number; inStorage: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"state" | "district">("state");
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [blockGeoJSON, setBlockGeoJSON] = useState<any>(null);

  // Register District Map
  useEffect(() => {
    const mapData = JSON.parse(JSON.stringify(odishaMap));
    mapData.features.forEach((feature: any) => {
      feature.properties.name = feature.properties.district_name || feature.properties.dtname;
    });
    echarts.registerMap("AIAMS_ODISHA", mapData);
  }, []);

  // Fetch asset distribution
  useEffect(() => {
    const fetchData = async () => {
      try {
        const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
        const res = await fetch(`${base}/analytics/asset-distribution`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const json = await res.json();
        const { _summary, ...districts } = json;
        setSummary(_summary || null);
        setDistribution(districts);
      } catch (err) {
        console.error("Failed to load asset distribution:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Load block GeoJSON lazily
  useEffect(() => {
    fetch("/maps/odisha_blocks.json")
      .then((r) => r.json())
      .then((data) => setBlockGeoJSON(data))
      .catch((e) => console.error("Failed to load block GeoJSON", e));
  }, []);

  // Normalize district name matching
  const findDistrictData = (name: string): DistrictData | undefined => {
    const direct = distribution[name];
    if (direct) return direct;
    const key = Object.keys(distribution).find(
      (k) => k.toLowerCase().replace(/[^a-z]/g, "") === name.toLowerCase().replace(/[^a-z]/g, "")
    );
    return key ? distribution[key] : undefined;
  };

  // Summary stats — use _summary from API for accurate global unique counts
  const totalStats = useMemo(() => {
    if (summary) {
      return {
        totalAssets: summary.totalUniqueAssets,
        totalQuantity: summary.totalQuantity,
        active: summary.active,
        underMaint: summary.underMaintenance,
        inStorage: summary.inStorage,
      };
    }
    let totalAssets = 0, totalQuantity = 0, active = 0, underMaint = 0, inStorage = 0;
    Object.values(distribution).forEach((d) => {
      totalAssets += d.totalAssets;
      totalQuantity += d.totalQuantity;
      active += d.active;
      underMaint += d.underMaintenance;
      inStorage += d.inStorage;
    });
    return { totalAssets, totalQuantity, active, underMaint, inStorage };
  }, [distribution, summary]);

  // Color scale helper
  const getColor = (value: number, max: number) => {
    if (max === 0) return "#e2e8f0";
    const ratio = value / max;
    if (ratio > 0.7) return "#1e3a5f";
    if (ratio > 0.5) return "#2563eb";
    if (ratio > 0.3) return "#60a5fa";
    if (ratio > 0.1) return "#93c5fd";
    if (ratio > 0) return "#bfdbfe";
    return "#e2e8f0";
  };

  const maxDistrictQuantity = useMemo(() => {
    return Math.max(...Object.values(distribution).map((d) => d.totalQuantity), 1);
  }, [distribution]);

  // District-level ECharts option
  const stateMapOption = useMemo(() => {
    const mapData = Object.keys(distribution)
      .filter((name) => name !== "Unassigned" && name !== "_summary")
      .map((name) => ({
        name,
        value: distribution[name].totalQuantity,
      }));

    // Also ensure we include districts from GeoJSON that may have different names
    const geoNames = (odishaMap as any).features.map(
      (f: any) => f.properties.district_name || f.properties.dtname
    );
    geoNames.forEach((gn: string) => {
      if (!mapData.find((d) => d.name === gn)) {
        const dd = findDistrictData(gn);
        if (dd) {
          mapData.push({ name: gn, value: dd.totalQuantity });
        }
      }
    });

    return {
      tooltip: {
        trigger: "item",
        formatter: (params: any) => {
          const dd = findDistrictData(params.name);
          if (!dd)
            return `<div class="font-bold text-sm">${params.name}</div><div class="text-xs text-slate-400">No asset data</div>`;
          return `
            <div class="font-bold text-sm mb-1">${params.name}</div>
            <div class="text-xs"><b>Total Assets:</b> ${dd.totalAssets} (Qty: ${dd.totalQuantity})</div>
            <div class="text-xs text-emerald-600">Active: ${dd.active}</div>
            <div class="text-xs text-amber-600">Under Maintenance: ${dd.underMaintenance}</div>
            <div class="text-xs text-purple-600">In Storage: ${dd.inStorage}</div>
            <div class="text-[10px] text-slate-400 mt-1">Double-click to drill down</div>
          `;
        },
        backgroundColor: "rgba(255,255,255,0.96)",
        borderColor: "#cbd5e1",
        textStyle: { color: "#1e293b" },
      },
      visualMap: {
        min: 0,
        max: maxDistrictQuantity,
        left: "left",
        top: "bottom",
        text: ["High Density", "Low Density"],
        calculable: true,
        inRange: {
          color: ["#dbeafe", "#93c5fd", "#3b82f6", "#1e40af", "#1e3a5f"],
        },
      },
      series: [
        {
          name: "Asset Density",
          type: "map",
          map: "AIAMS_ODISHA",
          roam: true,
          label: {
            show: true,
            color: "#1e293b",
            fontSize: 9,
            fontWeight: "bold",
          },
          emphasis: {
            label: { show: true, color: "#000", fontSize: 11 },
            itemStyle: { areaColor: "#fde047" },
          },
          select: { itemStyle: { areaColor: "#fde047" } },
          data: mapData,
        },
      ],
    };
  }, [distribution, maxDistrictQuantity]);

  // Handle district click => drill down
  const handleDistrictClick = (params: any) => {
    if (!params.name) return;
    setSelectedDistrict(params.name);
    setView("district");
    setSelectedBlock(null);

    // Register block map for this district
    if (blockGeoJSON) {
      const districtBlocks = {
        type: "FeatureCollection",
        features: blockGeoJSON.features.filter((f: any) => {
          const dn = (f.properties.district_name || "").toLowerCase().replace(/[^a-z]/g, "");
          const pn = params.name.toLowerCase().replace(/[^a-z]/g, "");
          return dn === pn || dn.includes(pn.split(" ")[0]);
        }),
      };
      districtBlocks.features.forEach((f: any) => {
        f.properties.name = f.properties.block_name;
      });
      echarts.registerMap(`AIAMS_BLOCK_${params.name}`, districtBlocks as any);
    }
  };

  // Block-level map option
  const blockMapOption = useMemo(() => {
    if (!selectedDistrict) return {};
    const dd = findDistrictData(selectedDistrict);
    if (!dd) return {};

    const blockEntries = Object.entries(dd.blocks);
    const maxBlockQty = Math.max(...blockEntries.map(([, b]) => b.totalQuantity), 1);

    const mapData = blockEntries.map(([name, b]) => ({
      name,
      value: b.totalQuantity,
    }));

    return {
      tooltip: {
        trigger: "item",
        formatter: (params: any) => {
          const bd = dd.blocks[params.name];
          if (!bd)
            return `<div class="font-bold text-sm">${params.name}</div><div class="text-xs text-slate-400">No data</div>`;
          return `
            <div class="font-bold text-sm mb-1">${params.name}</div>
            <div class="text-xs"><b>Assets:</b> ${bd.totalAssets} (Qty: ${bd.totalQuantity})</div>
            <div class="text-xs text-emerald-600">Active: ${bd.active}</div>
            <div class="text-xs text-amber-600">Under Maintenance: ${bd.underMaintenance}</div>
            <div class="text-xs text-purple-600">In Storage: ${bd.inStorage}</div>
            <div class="text-[10px] text-slate-400 mt-1">Click to view assets</div>
          `;
        },
        backgroundColor: "rgba(255,255,255,0.96)",
        borderColor: "#cbd5e1",
        textStyle: { color: "#1e293b" },
      },
      visualMap: {
        min: 0,
        max: maxBlockQty,
        left: "left",
        top: "bottom",
        text: ["High", "Low"],
        calculable: true,
        inRange: {
          color: ["#dcfce7", "#86efac", "#22c55e", "#15803d", "#14532d"],
        },
      },
      series: [
        {
          name: "Block Assets",
          type: "map",
          map: `AIAMS_BLOCK_${selectedDistrict}`,
          roam: true,
          label: {
            show: true,
            color: "#1e293b",
            fontSize: 9,
            fontWeight: "bold",
          },
          emphasis: {
            label: { show: true, color: "#000", fontSize: 11 },
            itemStyle: { areaColor: "#fde047" },
          },
          data: mapData,
        },
      ],
    };
  }, [selectedDistrict, distribution]);

  const handleBlockClick = (params: any) => {
    if (!params.name || !selectedDistrict) return;
    setSelectedBlock(params.name);
  };

  const selectedDistrictData = selectedDistrict ? findDistrictData(selectedDistrict) : undefined;
  const selectedBlockData =
    selectedDistrictData && selectedBlock ? selectedDistrictData.blocks[selectedBlock] : undefined;

  // Top districts ranking
  const districtRanking = useMemo(() => {
    return Object.entries(distribution)
      .filter(([name]) => name !== "Unknown" && name !== "_summary")
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [distribution]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asset Mapping"
        subtitle="Geographic distribution of assets across Odisha"
        actions={
          <div className="flex gap-2">
            {view === "district" && (
              <button
                onClick={() => {
                  setView("state");
                  setSelectedDistrict(null);
                  setSelectedBlock(null);
                }}
                className="px-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-200 flex items-center gap-2"
              >
                <ArrowLeft size={14} /> Back to State View
              </button>
            )}
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
            >
              Refresh Data
            </button>
          </div>
        }
      />

      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-sm text-slate-500">
        <button
          onClick={() => { setView("state"); setSelectedDistrict(null); setSelectedBlock(null); }}
          className={`hover:text-blue-600 ${view === "state" ? "font-bold text-slate-800" : ""}`}
        >
          Odisha
        </button>
        {selectedDistrict && (
          <>
            <ChevronRight size={14} />
            <button
              onClick={() => setSelectedBlock(null)}
              className={`hover:text-blue-600 ${view === "district" && !selectedBlock ? "font-bold text-slate-800" : ""}`}
            >
              {selectedDistrict}
            </button>
          </>
        )}
        {selectedBlock && (
          <>
            <ChevronRight size={14} />
            <span className="font-bold text-slate-800">{selectedBlock}</span>
          </>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Assets</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{totalStats.totalAssets}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Quantity</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{totalStats.totalQuantity.toLocaleString()}</div>
        </div>
        <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 shadow-sm">
          <div className="text-xs text-emerald-600 font-medium uppercase tracking-wider">Active</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{totalStats.active}</div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs text-amber-600 font-medium uppercase tracking-wider">Under Maintenance</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{totalStats.underMaint}</div>
        </div>
        <div className="bg-purple-50 rounded-xl border border-purple-200 p-4 shadow-sm">
          <div className="text-xs text-purple-600 font-medium uppercase tracking-wider">In Storage</div>
          <div className="text-2xl font-bold text-purple-700 mt-1">{totalStats.inStorage}</div>
        </div>
      </div>

      {loading ? (
        <div className="h-96 flex items-center justify-center bg-white rounded-xl border border-slate-200">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
            <p className="text-slate-500 text-sm">Loading Asset Distribution...</p>
          </div>
        </div>
      ) : view === "state" ? (
        /* =================== STATE VIEW =================== */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm h-[600px] flex flex-col">
            <h3 className="font-semibold text-slate-800 mb-4 px-2 flex items-center gap-2">
              <MapPin size={16} className="text-blue-500" />
              District Asset Density Heatmap
              <span className="text-xs text-slate-400 font-normal ml-2">(Double-click district to drill down)</span>
            </h3>
            <div className="flex-1 min-h-0">
              <ReactECharts
                option={stateMapOption}
                style={{ height: "100%", width: "100%" }}
                onEvents={{ click: handleDistrictClick }}
              />
            </div>
          </div>

          {/* District Ranking Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-0 shadow-sm overflow-hidden flex flex-col max-h-[580px]">
              <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                <BarChart3 size={16} className="text-slate-500" />
                <h3 className="font-semibold text-slate-800 text-sm">District Ranking (by Quantity)</h3>
              </div>
              <div className="overflow-y-auto flex-1">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 bg-slate-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-2">#</th>
                      <th className="px-4 py-2">District</th>
                      <th className="px-4 py-2 text-right">Assets</th>
                      <th className="px-4 py-2 text-right">Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {districtRanking.map((d, i) => (
                      <tr
                        key={d.name}
                        className="hover:bg-blue-50 cursor-pointer transition-colors"
                        onClick={() => handleDistrictClick({ name: d.name })}
                      >
                        <td className="px-4 py-3 text-slate-400 font-mono text-xs">{i + 1}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{d.name}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-600">{d.totalAssets}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                            {d.totalQuantity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =================== DISTRICT DRILL-DOWN VIEW =================== */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Block Map */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm h-[600px] flex flex-col">
            <h3 className="font-semibold text-slate-800 mb-4 px-2 flex items-center gap-2">
              <Layers size={16} className="text-green-500" />
              Block-wise Distribution — {selectedDistrict}
              <span className="text-xs text-slate-400 font-normal ml-2">(Click block to view assets)</span>
            </h3>
            <div className="flex-1 min-h-0">
              {blockGeoJSON ? (
                <ReactECharts
                  key={selectedDistrict}
                  option={blockMapOption}
                  style={{ height: "100%", width: "100%" }}
                  onEvents={{ click: handleBlockClick }}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                  Loading block geometry...
                </div>
              )}
            </div>
          </div>

          {/* Block Details Panel */}
          <div className="space-y-4">
            {/* District Summary */}
            {selectedDistrictData && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-800 mb-3">{selectedDistrict} Summary</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-blue-50 rounded-lg text-center">
                    <div className="text-xs text-blue-600">Total Assets</div>
                    <div className="text-xl font-bold text-blue-800">{selectedDistrictData.totalAssets}</div>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg text-center">
                    <div className="text-xs text-slate-500">Total Qty</div>
                    <div className="text-xl font-bold text-slate-800">{selectedDistrictData.totalQuantity}</div>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-lg text-center">
                    <div className="text-xs text-emerald-600">Active</div>
                    <div className="text-xl font-bold text-emerald-700">{selectedDistrictData.active}</div>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-lg text-center">
                    <div className="text-xs text-amber-600">Maintenance</div>
                    <div className="text-xl font-bold text-amber-700">{selectedDistrictData.underMaintenance}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Block List */}
            {selectedDistrictData && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[350px]">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-semibold text-slate-800 text-sm">Blocks in {selectedDistrict}</h3>
                </div>
                <div className="overflow-y-auto flex-1">
                  <table className="w-full text-sm">
                    <thead className="text-xs text-slate-500 bg-slate-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left">Block</th>
                        <th className="px-4 py-2 text-right">Assets</th>
                        <th className="px-4 py-2 text-right">Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(selectedDistrictData.blocks)
                        .sort(([, a], [, b]) => b.totalQuantity - a.totalQuantity)
                        .map(([blockName, b]) => (
                          <tr
                            key={blockName}
                            className={`hover:bg-green-50 cursor-pointer transition-colors ${selectedBlock === blockName ? "bg-green-50" : ""}`}
                            onClick={() => setSelectedBlock(blockName)}
                          >
                            <td className="px-4 py-3 font-medium text-slate-700">{blockName}</td>
                            <td className="px-4 py-3 text-right font-mono text-slate-600">{b.totalAssets}</td>
                            <td className="px-4 py-3 text-right">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700">
                                {b.totalQuantity}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================== BLOCK ASSET DETAIL MODAL =================== */}
      {selectedBlock && selectedBlockData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setSelectedBlock(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-xl font-bold text-slate-800">
                  {selectedBlock} Block — {selectedDistrict}
                </h3>
                <p className="text-sm text-slate-500">
                  {selectedBlockData.totalAssets} assets • {selectedBlockData.totalQuantity} total quantity
                </p>
              </div>
              <button
                onClick={() => setSelectedBlock(null)}
                className="p-2 hover:bg-slate-200 rounded-full"
              >
                <span className="text-xl font-bold text-slate-500">×</span>
              </button>
            </div>

            {/* Status Summary */}
            <div className="grid grid-cols-3 gap-3 p-4 border-b border-slate-100">
              <div className="p-3 bg-emerald-50 rounded-lg text-center">
                <div className="text-xs text-emerald-600">Active</div>
                <div className="text-lg font-bold text-emerald-700">{selectedBlockData.active}</div>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg text-center">
                <div className="text-xs text-amber-600">Under Maintenance</div>
                <div className="text-lg font-bold text-amber-700">{selectedBlockData.underMaintenance}</div>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg text-center">
                <div className="text-xs text-purple-600">In Storage</div>
                <div className="text-lg font-bold text-purple-700">{selectedBlockData.inStorage}</div>
              </div>
            </div>

            {/* Asset Table */}
            <div className="overflow-y-auto flex-1 p-4">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-2">Asset Name</th>
                    <th className="px-4 py-2">Category</th>
                    <th className="px-4 py-2">Location</th>
                    <th className="px-4 py-2 text-center">Total</th>
                    <th className="px-4 py-2 text-center">Active</th>
                    <th className="px-4 py-2 text-center">Maint.</th>
                    <th className="px-4 py-2 text-center">Storage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedBlockData.assets.map((asset, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-800">{asset.name}</td>
                      <td className="px-4 py-3 text-slate-600">{asset.category}</td>
                      <td className="px-4 py-3 text-slate-600">{asset.location}</td>
                      <td className="px-4 py-3 text-center font-mono font-bold">{asset.quantity}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">{asset.active}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700">{asset.maintenance}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">{asset.inStorage}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
