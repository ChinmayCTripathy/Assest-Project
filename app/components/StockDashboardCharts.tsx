"use client";

import { useMemo, useState, useRef } from "react";
import { Card } from "@/app/components/Card";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend } from "chart.js";
import { Line, Pie } from "react-chartjs-2";
import EnlargeableLineChart from "@/app/components/EnlargeableLineChart";
import { Maximize2, RotateCcw, X, ArrowLeft } from "lucide-react";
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

  const pieConfig = useMemo(() => {
    if (multiSeries.categories[0] === "No Data") {
      return {
        data: {
          labels: ["No Data"],
          datasets: [{ data: [1], backgroundColor: ["#e2e8f0"] }, { data: [1], backgroundColor: ["#e2e8f0"] }],
        },
        options: { responsive: true, maintainAspectRatio: false },
      };
    }

    const categories = multiSeries.categories;
    const outerSlices = multiSeries.outerSlices;

    const baseColors = ["#2563eb", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#0ea5e9", "#facc15"];
    const GREY = "#e2e8f0";

    const getCategoryColor = (idx: number, cat: string) => {
      if (highlighted && highlighted.key !== cat) return withAlpha(GREY, 0.7); // gray for non-highlighted
      return withAlpha(baseColors[idx % baseColors.length], 0.55);
    };

    const getStatusColor = (key: InventoryStatusKey, cat: string) => {
      if (highlighted && highlighted.key !== cat) return withAlpha(GREY, 0.7); // gray for non-highlighted
      return inventoryStatusColors[key];
    };

    const data = {
      labels: categories,
      datasets: [
        {
          label: "Status",
          data: outerSlices.map((s) => s.total),
          backgroundColor: outerSlices.map((s) => getStatusColor(s.statusKey, s.category)),
          borderColor: "#fff",
          borderWidth: 1,
          hoverOffset: highlighted ? 0 : 4, // no hover effect when highlighted
        },
        {
          label: "Categories",
          data: categories.map((c) => multiSeries.categoryTotals[c] || 0),
          backgroundColor: categories.map((c, i) => getCategoryColor(i, c)),
          borderColor: "#fff",
          borderWidth: 1,
          hoverOffset: highlighted ? 0 : 4, // no hover effect when highlighted
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "0%",
      onClick: (_: any, elements: any[]) => {
        if (!elements.length) {
          setHighlighted(null); // reset if clicked outside
          return;
        }
        const el = elements[0];
        const category =
          el.datasetIndex === 1 ? categories[el.index] : multiSeries.outerSlices[el.index]?.category || "";

        if (category) {
          setHighlighted({ key: category, level: "category", related: new Set() });
        }
      },
      onDblClick: (event: any, elements: any[]) => {
        if (!elements.length) {
          setHighlighted(null); // double-click outside → reset highlight
          return;
        }
        const el = elements[0];
        const category =
          el.datasetIndex === 1 ? categories[el.index] : multiSeries.outerSlices[el.index]?.category || "";

        if (category) setSelectedCategory(category);
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          mode: "nearest" as const,
          intersect: true,
          callbacks: {
            title: (items: any) => {
              if (!items.length) return "";
              const item = items[0];
              if (item.datasetIndex === 1) return categories[item.dataIndex];
              const s = multiSeries.outerSlices[item.dataIndex];
              return s ? `${s.category} → ${inventoryStatusLabels[s.statusKey]}` : "";
            },
            label: (ctx: any) => {
              if (ctx.datasetIndex === 1) {
                const cat = categories[ctx.dataIndex];
                const items = Object.entries(multiSeries.categoryItems[cat] || {}).sort((a, b) => b[1] - a[1]);
                return items.length
                  ? items.slice(0, MAX_TOOLTIP_ITEMS).map(([n, q]) => `${truncateLabel(n)}: ${q}`)
                  : [`Total: ${multiSeries.categoryTotals[cat]}`];
              }
              const s = multiSeries.outerSlices[ctx.dataIndex];
              if (!s) return [];
              const items = Object.entries(multiSeries.categoryStatusItems[s.category]?.[s.statusKey] || {}).sort(
                (a, b) => b[1] - a[1]
              );
              return items.length
                ? items.slice(0, MAX_TOOLTIP_ITEMS).map(([n, q]) => `${truncateLabel(n)}: ${q}`)
                : [`Count: ${s.total}`];
            },
          },
        },
      },
    };

    return { data, options };
  }, [multiSeries, highlighted]);

  const handleDoubleClick = (event: React.MouseEvent) => {
    if (!pieRef.current) return;
    const chart = pieRef.current;
    const elements = chart.getElementsAtEventForMode(event.nativeEvent, "nearest", { intersect: true }, false);

    // If no elements (clicked outside chart area) → reset highlight
    if (!elements?.length) {
      setHighlighted(null);
      return;
    }

    const el = elements[0];
    let category = "";

    if (el.datasetIndex === 1) {
      category = multiSeries.categories[el.index] || "";
    } else if (el.datasetIndex === 0) {
      category = multiSeries.outerSlices[el.index]?.category || "";
    }

    if (category) setSelectedCategory(category);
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
      "#2563eb", "#22c55e", "#f97316", "#a855f7", "#ef4444",
      "#14b8a6", "#0ea5e9", "#facc15", "#8b5cf6", "#ec4899",
    ];

    const itemData = itemList.map((it, i) => ({
      name: it.name,
      value: it.value,
      fullName: it.fullName,
      status: it.status,
      itemStyle: {
        color: baseColors[i % baseColors.length],
        shadowBlur: 18,
        shadowColor: "rgba(0,0,0,0.5)",
        shadowOffsetX: 5,
        shadowOffsetY: 6,
      },
    }));

    // Outer ring: Status summary - FIXED with explicit type
    const statusData = inventoryStatusOrder
      .filter((k: InventoryStatusKey) => (statusTotals[k] ?? 0) > 0)
      .map((k: InventoryStatusKey) => ({
        name: inventoryStatusLabels[k],
        value: statusTotals[k],
        itemStyle: {
          color: inventoryStatusColors[k],
          shadowBlur: 22,
          shadowColor: "rgba(0,0,0,0.55)",
          shadowOffsetX: 6,
          shadowOffsetY: 8,
        },
      }));

    return {
      backgroundColor: "transparent",

      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(20,25,35,0.95)",
        borderColor: "transparent",
        textStyle: { color: "#fff", fontSize: 13 },
        formatter: (params: any) => {
    if (params.seriesIndex === 0) {
        return `
${params.data.fullName}
Qty: ${params.value}
Status: ${inventoryStatusLabels[params.data.status as InventoryStatusKey]}
        `;
    }
    return `${params.name}\nTotal: ${params.value}`;
},

      },

      series: [
        // Inner Ring: Inventory Items (starts from center)
        {
          name: "Items",
          type: "pie",
          radius: ["0%", "58%"],
          center: ["50%", "50%"],
          data: itemData,
          label: {
            show: true,
            position: "inside",
            formatter: "{b}",
            fontSize: 10,
            color: "#fff",
            textShadow: "1px 1px 2px rgba(0,0,0,0.7)",
          },
          labelLine: { show: false },
          emphasis: {
            scale: 1.08,
            itemStyle: { borderWidth: 2, borderColor: "#fff" },
          },
        },

        // Outer Ring: Status (tightly attached)
        {
          name: "Status",
          type: "pie",
          radius: ["58%", "92%"],
          center: ["50%", "50%"],
          data: statusData,
          label: {
            show: true,
            position: "outside",
            formatter: "{b}\n{d}%",
            fontSize: 11,
            color: "#222",
            textShadow: "0 1px 2px rgba(255,255,255,0.9)",
          },
          labelLine: {
            length: 8,
            length2: 4,
            lineStyle: { color: "#666" },
          },
          emphasis: {
            scale: 1.12,
            itemStyle: { borderWidth: 3, borderColor: "#ffffff" },
          },
        },
      ],

      graphic: [
        {
          type: "image",
          left: "center",
          top: "center",
          style: {
            image:
              "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='500' height='500'><defs><radialGradient id='g'><stop offset='0%' stop-color='rgba(255,255,255,0.35)'/><stop offset='100%' stop-color='rgba(0,0,0,0.22)'/></radialGradient></defs><circle cx='250' cy='250' r='240' fill='url(%23g)'/></svg>",
            width: 500,
            height: 500,
            opacity: 0.7,
          },
        },
      ],
    };
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <EnlargeableLineChart data={lineData} title="Stock Status Trend" heightClass="h-[300px]" />
        </Card>

        <Card className="p-4 relative">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Stock Distribution by Category</h3>

          <div className="absolute top-4 right-4 z-10 flex gap-2">
            <button
              onClick={() => setHighlighted(null)}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 bg-white/60 backdrop-blur-sm"
              title="Reset colors"
            >
              <RotateCcw size={16} />
            </button>
            <button
              onClick={() => setIsPieModalOpen(true)}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 bg-white/60 backdrop-blur-sm"
              title="Enlarge"
            >
              <Maximize2 size={16} />
            </button>
          </div>

          <div className="flex flex-col h-[300px]">
            <div className="flex-1 flex min-h-0">
              <div
                className="flex-1 relative flex items-center justify-center pt-4 cursor-pointer"
                onDoubleClick={handleDoubleClick}
              >
                <Pie ref={pieRef} data={pieConfig.data} options={pieConfig.options} />
              </div>

              <div className="flex flex-col gap-2.5 text-xs min-w-[140px] pl-4 py-3 justify-center">
                {pieConfig.data.labels?.map((label: any, i: number) => {
                  const colors = pieConfig.data.datasets[1].backgroundColor as string[];
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-8 h-3 rounded-sm" style={{ backgroundColor: colors[i] || "#e2e8f0" }} />
                      <span className="text-slate-700 font-medium truncate" title={label}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-6 text-xs pl-8">
              {["in_stock", "low", "overstock"].map((key) => (
                <div key={key} className="flex items-center gap-1.5">
                  <div className="w-8 h-3 rounded-sm" style={{ backgroundColor: inventoryStatusColors[key as InventoryStatusKey] }} />
                  <span className="text-slate-600 font-medium">{inventoryStatusLabels[key as InventoryStatusKey]}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Enlarged main view */}
      {isPieModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] p-6 flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900">Stock Distribution Detail</h2>
              <button onClick={() => setIsPieModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1">
              <Pie data={pieConfig.data} options={pieConfig.options} />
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
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-xl font-bold text-slate-900">{selectedCategory} Details</h2>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setHighlighted(null)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  <RotateCcw size={16} /> Refresh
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