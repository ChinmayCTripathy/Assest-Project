"use client";

import { useMemo, useState, useRef } from "react";
import { Card } from "@/app/components/Card";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend } from "chart.js";
import { Line, Pie } from "react-chartjs-2";
import EnlargeableLineChart from "@/app/components/EnlargeableLineChart";
import { Maximize2, RotateCcw, X, ChevronLeft } from "lucide-react";
import {
  deriveInventoryStatus,
  getInventoryTotalQuantity,
  inventoryStatusColors,
  inventoryStatusLabels,
  inventoryStatusOrder,
  type InventoryStatusKey,
} from "@/app/lib/inventoryStatus";

// ECharts
import ReactECharts from "echarts-for-react";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend);

type StockStatusPoint = { month: string; inStock: number; lowStock: number; overstock: number; critical?: number };
type InventoryItem = {
  name?: string;
  category?: string;
  quantity?: number | string;
  status?: string;
  minRequired?: number | string;
  reorderPoint?: number | string;
  maxLimit?: number | string;
  batches?: { quantity?: number | string }[];
};

type Props = {
  stockStatusTrend: StockStatusPoint[];
  inventoryItems: InventoryItem[];
};

export default function StockDashboardCharts({ stockStatusTrend, inventoryItems }: Props) {
  const [isPieModalOpen, setIsPieModalOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<{ key: string; level: "category"; related: Set<string> } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const pieRef = useRef<any>(null);

  const lineData = useMemo(() => {
    const fallbackLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const labels = stockStatusTrend.length ? stockStatusTrend.map((s) => s.month) : fallbackLabels;
    const empty = new Array(labels.length).fill(0);
    return {
      labels,
      datasets: [
        {
          label: inventoryStatusLabels.in_stock,
          data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.inStock) : empty,
          borderColor: inventoryStatusColors.in_stock,
          backgroundColor: inventoryStatusColors.in_stock,
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: inventoryStatusLabels.low,
          data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.lowStock) : empty,
          borderColor: inventoryStatusColors.low,
          backgroundColor: inventoryStatusColors.low,
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: inventoryStatusLabels.overstock,
          data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.overstock) : empty,
          borderColor: inventoryStatusColors.overstock,
          backgroundColor: inventoryStatusColors.overstock,
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    };
  }, [stockStatusTrend]);

  const MAX_TOOLTIP_ITEMS = 8;
  const truncateLabel = (value: string, max = 28) => (value.length > max ? `${value.slice(0, max - 3)}...` : value);
  const withAlpha = (hex: string, alpha: number) => {
    const normalized = hex.replace("#", "");
    const value = Number.parseInt(normalized, 16);
    const r = (value >> 16) & 255;
    const g = (value >> 8) & 255;
    const b = value & 255;
    const clamped = Math.min(1, Math.max(0, alpha));
    return `rgba(${r}, ${g}, ${b}, ${clamped})`;
  };

  const multiSeries = useMemo(() => {
    if (!inventoryItems.length) {
      return {
        categories: ["No Data"],
        categoryTotals: { "No Data": 1 },
        categoryItems: { "No Data": {} },
        categoryStatusItems: {},
        categoryItemStatus: {},
        categoryStatusTotals: { "No Data": { critical: 0, low: 0, overstock: 0, in_stock: 0 } },
        outerSlices: [],
      };
    }

    const categoryTotals: Record<string, number> = {};
    const categoryItems: Record<string, Record<string, number>> = {};
    const categoryStatusTotals: Record<string, Record<InventoryStatusKey, number>> = {};
    const categoryStatusItems: Record<string, Record<InventoryStatusKey, Record<string, number>>> = {};
    const categoryItemStatus: Record<string, Record<string, InventoryStatusKey>> = {};
    const categoryOrder: string[] = [];

    inventoryItems.forEach((item) => {
      const category = String(item.category || "Uncategorized").trim() || "Uncategorized";
      const statusKey = deriveInventoryStatus(item);
      const name = String(item.name || "Unnamed Item").trim() || "Unnamed Item";
      const qty = Math.max(getInventoryTotalQuantity(item), 1);

      if (!categoryTotals[category]) {
        categoryTotals[category] = 0;
        categoryItems[category] = {};
        categoryStatusTotals[category] = { critical: 0, low: 0, overstock: 0, in_stock: 0 };
        categoryStatusItems[category] = { critical: {}, low: {}, overstock: {}, in_stock: {} };
        categoryItemStatus[category] = {};
        categoryOrder.push(category);
      }

      categoryTotals[category] += qty;
      categoryItems[category][name] = (categoryItems[category][name] || 0) + qty;
      categoryStatusTotals[category][statusKey] += qty;
      categoryStatusItems[category][statusKey][name] = (categoryStatusItems[category][statusKey][name] || 0) + qty;
      categoryItemStatus[category][name] = statusKey;
    });

    const categories = [...categoryOrder].sort((a, b) => a.localeCompare(b));

    const outerSlices: { category: string; statusKey: InventoryStatusKey; total: number }[] = [];
    categories.forEach((category) => {
      inventoryStatusOrder.forEach((statusKey) => {
        if (statusKey === "critical") return;
        const total = categoryStatusTotals[category]?.[statusKey] || 0;
        if (total > 0) outerSlices.push({ category, statusKey, total });
      });
    });

    return { categories, categoryTotals, categoryItems, categoryStatusItems, categoryItemStatus, categoryStatusTotals, outerSlices };
  }, [inventoryItems]);

  /* 
     REFACTORING TO ECHARTS 
     ----------------------
     Replaced ChartJS Pie with Apache ECharts for better visual control (nested pies, contiguous rings).
  */

  const getPieOption = useMemo(() => {
    if (multiSeries.categories[0] === "No Data") {
      return {
        title: { text: "No Data", left: "center", top: "center" },
        series: []
      };
    }

    const categories = multiSeries.categories;
    const outerSlices = multiSeries.outerSlices;

    const baseColors = ["#264653", "#ffc2d1", "#ff9671", "#ffc75f", "#d65db1", "#ff6f91", "#ff9671", "#ffc75f", "#0081cf", "#ced4da", "#ffbf69",
      "#38a3a5", "#57cc99", "#d6ccc2", "#ffccd5", "#ff8fa3", "#b5ead7", "#c7ecee", "#e0fbfc", "#f1f3f5", "#dfe7fd", "#c3bef0", "#a5a1f0", "#8e9bff",
      "#ffcfd2", "#f1c0e8", "#cfbaf0", "#a3c4f3", "#90dbf4", "#8eecf5", "#b9fbc0", "#faffd1", "#ffffff", "#a3c4f3", "#90dbf4", "#8eecf5", "#b9fbc0",
      "#faffd1", "#90a955", "#f4f1de", "#9fc4f0", "#3d405b", "#81b29a", "#f2cc8f", "#f4f1de", "#e07a5f", "#593d3b", "#81b29a", "#f2cc8f", "#90a955",
      "#b1a7a6", "#c9d6df", "#52616b", "#f73859", "#e0aaff", "#7b2cbf", "#e4c1f9", "#f2cc8f", "#90a955", "#ffafcc", "#cdb4db",
      "#9bf6ff", "#a0c4ff", "#bdb2ff", "#ffc6ff", "#fffffc", "#d0f4de", "#f9f7f7", "#fca311", "#a7c957", "#f08a5d", "#b83b5e", "#718355", "#f08a5d",
      "#b83b5e", "#ffe169", "#538d22", "#5e548e", "#9a8c98", "#c9ada7", "#f2e9e4", "#aad576", "#4a4e69", "#9a8c98", "#c9ada7", "#f2e9e4", "#6d597a",
      "#4a4e67", "#e5c1bd", "#c9ada7", "#355070", "#6c5b7b", "#c06c84", "#f67280", "#f8b195", "#355070", "#6c5b7b", "#c06c84", "#f67280", "#f8b195",
      "#d8e2dc", "#ffe5d9", "#ffcad4", "#f4acb7", "#9d8189", "#b56576", "#fed0bb", "#90a955", "#ffcad4", "#f4acb7", "#9d8189",
      "#b56573", "#fed0bb", "#cb997e", "#dee8f4", "#9d8189", "#a5a58d", "#ffe8d6", "#6b705c", "#9f6f38", "#9b8dff"
    ];
    const GREY = "#e2e8f0";

    const getCategoryColor = (idx: number, cat: string) => {
      if (highlighted && highlighted.key !== cat) return withAlpha(GREY, 0.7);
      return baseColors[idx % baseColors.length];
    };

    const getStatusColor = (key: InventoryStatusKey, cat: string) => {
      // If highlighted, normal rules apply unless category mismatch
      if (highlighted && highlighted.key !== cat) return withAlpha(GREY, 0.7);
      return inventoryStatusColors[key];
    };

    const commonPieConfig = {
      type: 'pie',
      selectedMode: false,
      center: ['50%', '50%'],
      label: { show: false },
      emphasis: {
        scale: true,
        scaleSize: 10,
        itemStyle: {
          shadowBlur: 0,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      },
      itemStyle: {
        borderColor: 'transparent',
        borderWidth: 0,
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      }
    };

    return {
      title: { show: false }, // Ensure no "No Data" title persists
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const data = params.data;

          // Hovering Inner Ring (Category) -> Show items info
          if (params.seriesName === 'Category') {
            const categoryName = data.name;
            const items = multiSeries.categoryItems[categoryName] || {};
            const entries = Object.entries(items).sort((a, b) => b[1] - a[1]);
            const topEntries = entries.slice(0, 5);
            const remaining = entries.length - 5;

            let html = `<div style="font-weight:bold;margin-bottom:4px;">${categoryName}</div>`;
            html += `Total Qty: <b>${data.value}</b><br/><br/>`;
            html += `<div style="font-size:11px;opacity:0.9;">`;
            topEntries.forEach(([name, qty]) => {
              html += `${name}: ${qty}<br/>`;
            });
            if (remaining > 0) html += `<i>...and ${remaining} more</i>`;
            html += `</div>`;
            return html;
          }

          // Hovering Outer Ring (Status) -> Show items with this status
          if (params.seriesName === 'Status') {
            const categoryName = data.category;
            const statusKey = data.statusKey;
            const statusLabel = data.name;

            // Find items in this category that have this specific status
            const relevantItems: Record<string, number> = {};
            const catItems = multiSeries.categoryItemStatus[categoryName] || {};
            const catQtys = multiSeries.categoryItems[categoryName] || {};

            Object.keys(catItems).forEach(itemName => {
              if (catItems[itemName] === statusKey) {
                relevantItems[itemName] = catQtys[itemName];
              }
            });

            const entries = Object.entries(relevantItems).sort((a, b) => b[1] - a[1]);
            const topEntries = entries.slice(0, 5);
            const remaining = entries.length - 5;

            let html = `<div style="font-weight:bold;margin-bottom:4px;">${statusLabel}</div>`;
            html += `<span style="font-size:11px;color:#ccc">${categoryName}</span><br/>`
            html += `Count: <b>${data.value}</b><br/><br/>`;
            html += `<div style="font-size:11px;opacity:0.9;">`;
            topEntries.forEach(([name, qty]) => {
              html += `${name}: ${qty}<br/>`;
            });
            if (remaining > 0) html += `<i>...and ${remaining} more</i>`;
            html += `</div>`;
            return html;
          }

          return `${data.name}<br/>Count: ${data.value}`;
        }
      },
      series: [
        // Inner Ring: Categories
        {
          ...commonPieConfig,
          name: 'Category',
          radius: ['0%', '55%'],
          data: categories.map((c, i) => ({
            value: multiSeries.categoryTotals[c],
            name: c,
            itemStyle: { color: getCategoryColor(i, c) }
          }))
        },
        // Outer Ring: Status
        {
          ...commonPieConfig,
          name: 'Status',
          radius: ['55%', '90%'],
          data: outerSlices.map(s => ({
            value: s.total,
            name: inventoryStatusLabels[s.statusKey],
            category: s.category, // Metadata for interactions
            statusKey: s.statusKey,
            itemStyle: { color: getStatusColor(s.statusKey, s.category) }
          }))
        }
      ]
    };
  }, [multiSeries, highlighted]);

  // ECharts Events
  const onChartClick = (params: any) => {
    if (params.seriesName === 'Category') {
      const category = params.name;
      if (highlighted?.key === category) setHighlighted(null);
      else setHighlighted({ key: category, level: "category", related: new Set() });
    } else if (params.seriesName === 'Status') {
      const category = params.data.category;
      if (highlighted?.key === category) setHighlighted(null);
      else setHighlighted({ key: category, level: "category", related: new Set() });
    }
  };

  const onChartDblClick = (params: any) => {
    let category = "";
    if (params.seriesName === 'Category') category = params.name;
    else if (params.seriesName === 'Status') category = params.data.category;

    if (category) setSelectedCategory(category);
  };

  const onEvents = {
    'click': onChartClick,
    'dblclick': onChartDblClick
  };

  // Helper for Legend rendering to ensure consistent colors
  const getLegendColor = (i: number) => {
    const baseColors = ["#3b82f6", "#06b6d4", "#ec4899", "#6366f1", "#64748b", "#8b5cf6", "#eab308", "#14b8a6"];
    return baseColors[i % baseColors.length];
  };

  const getCategoryDetailOption = (category: string) => {
    if (!category || !multiSeries.categoryStatusTotals?.[category]) {
      return { title: { text: "No Data", left: "center", top: "center" } };
    }

    const statusTotals = multiSeries.categoryStatusTotals[category];
    const items = multiSeries.categoryItems[category] || {};

    // Inner ring: Individual inventory items
    const itemList = Object.entries(items)
      .map(([name, value]) => ({
        name: name.length > 16 ? name.substring(0, 13) + "..." : name,
        fullName: name,
        value,
        status: multiSeries.categoryItemStatus?.[category]?.[name] || "in_stock",
      }))
      .sort((a, b) => b.value - a.value);

    const baseColors = [
      "#3b82f6", "#06b6d4", "#ec4899", "#6366f1", "#64748b",
      "#8b5cf6", "#eab308", "#14b8a6", "#d946ef", "#0ea5e9",
    ];

    const itemData = itemList.map((it, i) => ({
      name: it.name,
      value: it.value,
      fullName: it.fullName,
      status: it.status,
      itemStyle: {
        color: baseColors[i % baseColors.length],
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      },
    }));

    // Outer ring: Status summary
    const statusData = inventoryStatusOrder
      .filter((k: InventoryStatusKey) => (statusTotals[k] ?? 0) > 0)
      .map((k: InventoryStatusKey) => ({
        name: inventoryStatusLabels[k],
        value: statusTotals[k],
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: inventoryStatusColors[k] }, // lighter/base
              { offset: 1, color: '#000000' } // darken logic needed or manual mapping
            ]
          },
          // Better approach: Use the helper to generate specific gradients
        },
      }));

    // Helper for 3D Gradient
    const get3DGradient = (baseColor: string) => {
      // Simple darken function/logic or just hardcoded opacity overly
      return {
        type: 'linear', x: 0, y: 0, x2: 1, y2: 1,
        colorStops: [
          { offset: 0, color: baseColor },
          { offset: 1, color: withAlpha(baseColor, 0.6) } // pseudo-darken
        ]
      };
    };
    // Actually, let's use a robust darken helper if possible, or just use the withAlpha logic to blend with black?
    // Let's implement a 'darken' helper quickly inside getCategoryDetailOption or use a fixed gradient map.

    // Better: simply apply shadow to simulate depth and keeping colors flat but popping?
    // User asked for "3D one".
    // Let's try to add proper shadows.


    return {
      backgroundColor: "transparent",

      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(20,25,35,0.95)",
        borderColor: "transparent",
        textStyle: { color: "#fff", fontSize: 13 },
        formatter: (params: any) => {
          if (params.seriesIndex === 0) {
            return `${params.data.fullName}<br/>Qty: ${params.value}<br/>Status: ${inventoryStatusLabels[params.data.status as InventoryStatusKey]}`;
          }
          return `${params.name}<br/>Total: ${params.value}`;
        },
      },

      series: [
        // Inner Ring: Inventory Items (starts from center)
        {
          name: "Items",
          type: "pie",
          selectedMode: false,
          radius: ["0%", "58%"],
          center: ["50%", "50%"],
          data: itemData.map(d => ({
            ...d,
            itemStyle: {
              color: {
                type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: d.itemStyle.color },
                  { offset: 1, color: withAlpha(d.itemStyle.color, 0.7) } // Darker bottom
                ]
              },
              shadowBlur: 10,
              shadowOffsetX: 4,
              shadowOffsetY: 4,
              shadowColor: 'rgba(0,0,0,0.3)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.3)'
            }
          })),
          label: {
            show: false,
            position: "inside",
            formatter: "{b}",
            fontSize: 10,
            color: "#fff",
            textShadow: "1px 1px 2px rgba(0,0,0,0.7)",
          },
          labelLine: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 10,
            itemStyle: { shadowBlur: 20, shadowOffsetX: 0, shadowOffsetY: 0 },
          },
        },

        // Outer Ring: Status (tightly attached)
        {
          name: "Status",
          type: "pie",
          selectedMode: false,
          radius: ["58%", "92%"],
          center: ["50%", "50%"],
          data: statusData.map(d => ({
            ...d,
            itemStyle: {
              color: {
                type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: inventoryStatusColors[d.name === 'In Stock' ? 'in_stock' : d.name === 'Low Stock' ? 'low' : d.name === 'Overstock' ? 'overstock' : 'in_stock'] },
                  { offset: 1, color: withAlpha(inventoryStatusColors[d.name === 'In Stock' ? 'in_stock' : d.name === 'Low Stock' ? 'low' : d.name === 'Overstock' ? 'overstock' : 'in_stock'], 0.7) }
                ]
              },
              shadowBlur: 10,
              shadowOffsetX: 4,
              shadowOffsetY: 4,
              shadowColor: 'rgba(0,0,0,0.3)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.3)'
            }
          })),
          label: {
            show: false,
            position: "outside",
            formatter: "{b}\n{d}%",
            fontSize: 11,
            color: "#222",
            textShadow: "0 1px 2px rgba(255,255,255,0.9)",
          },
          labelLine: {
            length: 15,
            length2: 10,
            lineStyle: { color: "#666" },
          },
          emphasis: {
            scale: true,
            scaleSize: 10,
            itemStyle: { shadowBlur: 20 },
          },
        },
      ],
    };
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <EnlargeableLineChart data={lineData} title="Inventory Status Trend" heightClass="h-[300px]" />
        </Card>

        <Card className="p-4 relative">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 text-center">Inventory Distribution by Category</h3>

          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex gap-3">
              <div className="w-20 h-10 rounded-lg overflow-hidden border border-orange-200 shadow-sm">
                <div className="h-full bg-gradient-to-t from-[#ea580c] to-[#ffedd5] relative">
                  <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Inner</span>
                  <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">Category</span>
                </div>
              </div>
              <div className="w-20 h-10 rounded-lg overflow-hidden border border-orange-200 shadow-sm">
                <div className="h-full bg-gradient-to-t from-[#ea580c] to-[#ffedd5] relative">
                  <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Outer</span>
                  <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">Status</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 z-10">
              <button
                onClick={() => setHighlighted(null)}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 bg-white/60 backdrop-blur-sm transition"
                title="Reset colors"
              >
                <RotateCcw size={16} />
              </button>
              <button
                onClick={() => setIsPieModalOpen(true)}
                className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 bg-white/60 backdrop-blur-sm transition"
                title="Enlarge"
              >
                <Maximize2 size={16} />
              </button>
            </div>
          </div>

          <div className="flex flex-col h-[240px]">
            <div className="flex-1 flex min-h-0">
              <div className="flex-1 relative flex items-center justify-center cursor-pointer">
                <ReactECharts
                  option={getPieOption}
                  notMerge={true}
                  style={{ // match parent
                    height: '100%',
                    width: '100%'
                  }}
                  onEvents={onEvents}
                />
              </div>

              {/* 
                  <div className="flex flex-col gap-2.5 text-xs min-w-[140px] pl-4 py-3 justify-center">
                  {multiSeries.categories.map((label, i) => {
                    if (label === "No Data") return null;
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-8 h-3 rounded-sm" style={{ backgroundColor: getLegendColor(i) || "#e2e8f0" }} />
                        <span className="text-slate-700 font-medium truncate" title={label}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div> 
                */}
            </div>

            {/* 
              <div className="mt-3 flex flex-wrap gap-6 text-xs pl-8">
              {["in_stock", "low", "overstock"].map((key) => (
                <div key={key} className="flex items-center gap-1.5">
                  <div className="w-8 h-3 rounded-sm" style={{ backgroundColor: inventoryStatusColors[key as InventoryStatusKey] }} />
                  <span className="text-slate-600 font-medium">{inventoryStatusLabels[key as InventoryStatusKey]}</span>
                </div>
              ))}
            </div> 
            */}
          </div>
        </Card>
      </div>

      {/* Enlarged main view */}
      {isPieModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] p-6 flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900">Stock Distribution Detail</h2>
              <div className="flex gap-3">
                <button
                  onClick={() => setHighlighted(null)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                  title="Reset Selection"
                >
                  <RotateCcw size={16} /> Restore
                </button>
                <button
                  onClick={() => setIsPieModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Close"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="flex-1">
              <ReactECharts
                option={getPieOption}
                style={{ height: '100%', width: '100%' }}
                onEvents={onEvents}
              />
            </div>
          </div>
        </div>
      )}

      {/* Category Detail Modal */}
      {selectedCategory && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] p-6 flex flex-col">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-xl font-bold text-slate-900">{selectedCategory} Details</h2>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setHighlighted(null)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  <RotateCcw size={16} /> Restore
                </button>
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-50/40 rounded-xl overflow-hidden">
              <ReactECharts
                option={getCategoryDetailOption(selectedCategory)}
                style={{ height: "100%", width: "100%" }}
                notMerge={true}
                lazyUpdate={true}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}