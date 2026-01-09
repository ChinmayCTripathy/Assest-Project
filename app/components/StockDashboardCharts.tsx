"use client";

import { useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend } from "chart.js";
import { Line, Pie } from "react-chartjs-2";
import EnlargeableLineChart from "@/app/components/EnlargeableLineChart";
import { Maximize2, RotateCcw, X } from "lucide-react";
import {
    deriveInventoryStatus,
    getInventoryTotalQuantity,
    inventoryStatusColors,
    inventoryStatusLabels,
    inventoryStatusOrder,
    type InventoryStatusKey,
} from "@/app/lib/inventoryStatus";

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
                {
                    label: inventoryStatusLabels.critical,
                    data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.critical ?? 0) : empty,
                    borderColor: inventoryStatusColors.critical,
                    backgroundColor: inventoryStatusColors.critical,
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
                categoryTotals: { "No Data": 1 } as Record<string, number>,
                categoryItems: { "No Data": {} } as Record<string, Record<string, number>>,
                categoryStatusItems: {} as Record<string, Record<InventoryStatusKey, Record<string, number>>>,
                outerSlices: [] as { category: string; statusKey: InventoryStatusKey; total: number }[],
                data: { labels: [], datasets: [] }
            };
        }

        const categoryTotals: Record<string, number> = {};
        const categoryItems: Record<string, Record<string, number>> = {};
        const categoryStatusTotals: Record<string, Record<InventoryStatusKey, number>> = {};
        const categoryStatusItems: Record<string, Record<InventoryStatusKey, Record<string, number>>> = {};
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
                categoryOrder.push(category);
            }

            categoryTotals[category] += qty;
            categoryItems[category][name] = (categoryItems[category][name] || 0) + qty;
            categoryStatusTotals[category][statusKey] += qty;
            categoryStatusItems[category][statusKey][name] = (categoryStatusItems[category][statusKey][name] || 0) + qty;
        });

        const categories = [...categoryOrder].sort((a, b) => a.localeCompare(b));

        const outerSlices: { category: string; statusKey: InventoryStatusKey; total: number }[] = [];
        categories.forEach((category) => {
            inventoryStatusOrder.forEach((statusKey) => {
                const total = categoryStatusTotals[category]?.[statusKey] || 0;
                if (total > 0) outerSlices.push({ category, statusKey, total });
            });
        });

        return { categories, categoryTotals, categoryItems, categoryStatusItems, outerSlices };
    }, [inventoryItems]);

    const pieConfig = useMemo(() => {
        if (!multiSeries.categories || multiSeries.categories[0] === "No Data") {
            const data = {
                labels: ["No Data"],
                datasets: [
                    { label: "Status", data: [1], backgroundColor: ["#e2e8f0"], borderColor: "#fff", borderWidth: 1 },
                    { label: "Categories", data: [1], backgroundColor: ["#e2e8f0"], borderColor: "#fff", borderWidth: 1 }
                ],
            };
            return { data, options: { responsive: true, maintainAspectRatio: false } };
        }

        const categories = multiSeries.categories;
        const outerSlices = multiSeries.outerSlices;

        // Colors Logic
        const baseColors = ["#2563eb", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#0ea5e9", "#facc15"];
        const GREY = "#e2e8f0";

        const getCategoryColor = (idx: number, category: string) => {
            const base = withAlpha(baseColors[idx % baseColors.length], 0.4 + (idx % 3) * 0.12);
            if (!highlighted) return base;
            return highlighted.key === category ? base : GREY;
        };

        const getStatusColor = (statusKey: InventoryStatusKey, category: string) => {
            const base = inventoryStatusColors[statusKey];
            if (!highlighted) return base;
            return highlighted.key === category ? base : GREY;
        };

        const categoryColors = categories.map((c, i) => getCategoryColor(i, c));
        const statusColors = outerSlices.map(s => getStatusColor(s.statusKey, s.category));

        const data = {
            labels: categories,
            datasets: [
                {
                    label: "Status",
                    data: outerSlices.map((slice) => slice.total),
                    backgroundColor: statusColors,
                    borderColor: "#ffffff",
                    borderWidth: 1,
                    hoverOffset: 2,
                    weight: 1,
                },
                {
                    label: "Categories",
                    data: categories.map((category) => multiSeries.categoryTotals[category] || 0),
                    backgroundColor: categoryColors,
                    borderColor: "#ffffff",
                    borderWidth: 1,
                    hoverOffset: 2,
                    weight: 1,
                },
            ]
        };

        const options = {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "0%",
            onClick: (evt: any, elements: any[]) => {
                if (!elements || elements.length === 0) {
                    setHighlighted(null);
                    return;
                }
                const el = elements[0];
                let category = "";

                if (el.datasetIndex === 1) { // Category Ring
                    category = categories[el.index];
                } else if (el.datasetIndex === 0) { // Status Ring
                    category = outerSlices[el.index]?.category || "";
                }

                if (category) {
                    setHighlighted({ key: category, level: "category", related: new Set() });
                }
            },
            plugins: {
                legend: {
                    display: false,
                },
                tooltip: {
                    mode: "nearest" as const,
                    intersect: true,
                    callbacks: {
                        title: (items: any) => {
                            if (!items?.length) return "";
                            const item = items[0];
                            if (item.datasetIndex === 1) return categories[item.dataIndex] || "";
                            const slice = outerSlices[item.dataIndex];
                            return slice ? `${slice.category} \u2192 ${inventoryStatusLabels[slice.statusKey]}` : "";
                        },
                        label: (ctx: any) => {
                            if (ctx.datasetIndex === 1) { // Category Ring
                                const category = categories[ctx.dataIndex];
                                const items = Object.entries(multiSeries.categoryItems[category] || {}).sort((a, b) => b[1] - a[1]);
                                if (!items.length) return [`Total: ${multiSeries.categoryTotals[category] || 0}`];

                                const lines = items.map(([name, qty]) => `${truncateLabel(name, 25)}: ${qty}`);
                                if (lines.length > MAX_TOOLTIP_ITEMS) {
                                    const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                                    trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                                    return trimmed;
                                }
                                return lines;
                            }
                            if (ctx.datasetIndex === 0) { // Status Ring
                                const slice = outerSlices[ctx.dataIndex];
                                if (!slice) return [];
                                const items = Object.entries(multiSeries.categoryStatusItems[slice.category]?.[slice.statusKey] || {}).sort((a, b) => b[1] - a[1]);
                                if (!items.length) return [`Count: ${slice.total}`];

                                const lines = items.map(([name, qty]) => `${truncateLabel(name, 25)}: ${qty}`);
                                if (lines.length > MAX_TOOLTIP_ITEMS) {
                                    const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                                    trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                                    return trimmed;
                                }
                                return lines;
                            }
                            return [];
                        }
                    }
                }
            },
        };

        return { data, options };
    }, [multiSeries, highlighted]);

    const PieChartRender = ({ heightClass }: { heightClass: string }) => (
        <div className="relative w-full h-full flex flex-col">
            <div className={heightClass}>
                <Pie data={pieConfig.data} options={pieConfig.options} />
            </div>
        </div>
    );

    return (
        <>
            <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-4">
                    <EnlargeableLineChart data={lineData} title="Stock Status Trend" heightClass="h-[300px]" />
                </Card>
                <Card className="p-4 relative">
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">Stock Distribution by Category</h3>

                    {/* Buttons (Fixed Position) */}
                    <div className="absolute top-4 right-4 z-10 flex gap-2">
                        <button
                            onClick={(e) => { e.stopPropagation(); setHighlighted(null); }}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition bg-white/50 backdrop-blur"
                            title="Restore Default Colors"
                        >
                            <RotateCcw className="h-4 w-4" />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); setIsPieModalOpen(true); }}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition bg-white/50 backdrop-blur"
                            title="Enlarge"
                        >
                            <Maximize2 className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Main Layout Container */}
                    <div className="flex flex-col h-[300px]">
                        {/* Top Section: Chart + Category Legend */}
                        <div className="flex-1 flex flex-row min-h-0">
                            {/* Chart (Centered in remaining space of top row) */}
                            <div className="flex-1 relative flex items-center justify-center pt-4">
                                <PieChartRender heightClass="h-full w-full" />
                            </div>

                            {/* Right Column: Custom Category Legend */}
                            <div className="flex flex-col gap-3 text-xs min-w-[140px] pl-4 py-2 justify-center">
                                {pieConfig.data.labels?.map((label, idx) => {
                                    const ds = pieConfig.data.datasets[1];
                                    const bgColors = Array.isArray(ds?.backgroundColor) ? ds.backgroundColor : [];
                                    const color = bgColors[idx] || "#e2e8f0";
                                    return (
                                        <div key={idx} className="flex items-center gap-2">
                                            <span className="w-8 h-3 rounded-[2px] flex-shrink-0" style={{ backgroundColor: color as string }}></span>
                                            <span className="text-slate-600 font-medium truncate" title={label as string}>{label as string}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Status Legend (Bottom Full Width) */}
                        <div className="mt-2 flex flex-wrap items-center justify-center gap-6 text-xs h-8 shrink-0">
                            <div className="flex items-center gap-1.5">
                                <span className="h-3 w-8 rounded-sm" style={{ backgroundColor: inventoryStatusColors.in_stock }}></span>
                                <span className="text-slate-600 font-medium">{inventoryStatusLabels.in_stock}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-3 w-8 rounded-sm" style={{ backgroundColor: inventoryStatusColors.low }}></span>
                                <span className="text-slate-600 font-medium">{inventoryStatusLabels.low}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-3 w-8 rounded-sm" style={{ backgroundColor: inventoryStatusColors.overstock }}></span>
                                <span className="text-slate-600 font-medium">{inventoryStatusLabels.overstock}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-3 w-8 rounded-sm" style={{ backgroundColor: inventoryStatusColors.critical }}></span>
                                <span className="text-slate-600 font-medium">{inventoryStatusLabels.critical}</span>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            {isPieModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] p-6 flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold text-slate-900">Stock Distribution Detail</h2>
                            <button onClick={() => setIsPieModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="h-5 w-5" /></button>
                        </div>
                        <div className="flex-1 min-h-0">
                            <Pie data={pieConfig.data} options={pieConfig.options} />
                        </div>
                        <div className="mt-4 flex justify-end">
                            <button onClick={() => setHighlighted(null)} className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg">
                                <RotateCcw className="h-4 w-4" /> Restore Default Colors
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
