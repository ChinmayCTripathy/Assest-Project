"use client";

import { useMemo, useState, useRef } from "react";
import { Pie } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    ArcElement,
    Tooltip,
    Legend,
    ChartData,
    ChartEvent,
    ActiveElement,
} from "chart.js";
import { Maximize2, RotateCcw, X } from "lucide-react";

ChartJS.register(CategoryScale, LinearScale, ArcElement, Tooltip, Legend);

type SimpleAsset = {
    name?: string;
    type?: string;
    category?: string;
    quantity?: number | string;
    status?: string;
};

interface AssetDistributionChartProps {
    assets: SimpleAsset[];
    loading?: boolean;
    error?: string | null;
}

export default function AssetDistributionChart({ assets, loading, error }: AssetDistributionChartProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [highlighted, setHighlighted] = useState<{ key: string; level: "type" | "category" | "status"; related: Set<string> } | null>(null);
    const chartRef = useRef<any>(null);

    const normalize = (str: any, fallback = "") => String(str || "").trim() || fallback;
    const normalizeQty = (val: any) => { const n = Number(val); return n > 0 ? n : 1; };

    const { data, options, logic } = useMemo(() => {
        // 1. Process Data Hierarchy
        // Key format: `${type}:::${category}`
        const categoryMap: Record<string, string> = {}; // composite key -> type
        const categoryNameMap: Record<string, string> = {}; // composite key -> original category name
        const statusMap: Record<string, string> = {}; // statusId -> composite category

        // Helpers for tooltips
        const typeCategoryTotals: Record<string, Record<string, number>> = {}; // Type -> CategoryName -> Count
        const categoryItems: Record<string, Record<string, number>> = {}; // composite key -> ItemName -> Count
        const statusSliceItems: Record<string, Record<string, number>> = {}; // SliceID -> ItemName -> Count

        // Buckets
        const typeCounts: Record<string, number> = {};
        const categoryCounts: Record<string, number> = {}; // Keyed by composite key
        const statusSlices: { id: string; compositeCategory: string; status: string; count: number }[] = [];

        // Aggregation
        const typeOrder: string[] = [];
        const categoryOrder: string[] = []; // Contains composite keys

        assets.forEach((a) => {
            const type = normalize(a.type, "Other").toLowerCase() === "it assets" ? "IT Asset" : normalize(a.type, "Other");
            const categoryName = normalize(a.category, "Uncategorized");
            const status = normalize(a.status, "Active");
            const name = normalize(a.name, "Unnamed Asset");
            const qty = normalizeQty(a.quantity);

            const compositeCategory = `${type}:::${categoryName}`;

            // Type Level
            if (!typeCounts[type]) {
                typeCounts[type] = 0;
                typeOrder.push(type);
                typeCategoryTotals[type] = {};
            }
            typeCounts[type] += qty;
            typeCategoryTotals[type][categoryName] = (typeCategoryTotals[type][categoryName] || 0) + qty;

            // Category Level
            if (!categoryCounts[compositeCategory]) {
                categoryCounts[compositeCategory] = 0;
                categoryOrder.push(compositeCategory);
                categoryMap[compositeCategory] = type;
                categoryNameMap[compositeCategory] = categoryName;
                categoryItems[compositeCategory] = {};
            }
            categoryCounts[compositeCategory] += qty;
            categoryItems[compositeCategory][name] = (categoryItems[compositeCategory][name] || 0) + qty;

            // Status Level (Sliced by Composite Category)
            let slice = statusSlices.find((s) => s.compositeCategory === compositeCategory && s.status === status);
            if (!slice) {
                // We use compositeCategory as the 'category' field for internal linking
                slice = { id: `${compositeCategory}_${status}`, compositeCategory: compositeCategory, status, count: 0 };
                statusSlices.push(slice);
                statusMap[slice.id] = compositeCategory;
                statusSliceItems[slice.id] = {};
            }
            slice.count += qty;
            statusSliceItems[slice.id][name] = (statusSliceItems[slice.id][name] || 0) + qty;
        });

        // Sort orders for consistency
        // Sort types by count descending so the largest slice gets the first color (Blue)
        typeOrder.sort((a, b) => {
            const diff = typeCounts[b] - typeCounts[a];
            if (diff !== 0) return diff;
            return a.localeCompare(b);
        });

        // Sort categories primarily by Type match (to align rings), then by count descending within type
        categoryOrder.sort((a, b) => {
            const typeA = categoryMap[a];
            const typeB = categoryMap[b];

            // First align by type order
            const typeIndexA = typeOrder.indexOf(typeA);
            const typeIndexB = typeOrder.indexOf(typeB);
            if (typeIndexA !== typeIndexB) return typeIndexA - typeIndexB;

            // Then sort by category count (descending) or name
            const countA = categoryCounts[a];
            const countB = categoryCounts[b];
            if (countB !== countA) return countB - countA;

            return categoryNameMap[a].localeCompare(categoryNameMap[b]);
        });

        // Sort status slices to match category order
        statusSlices.sort((a, b) => {
            const catCompare = categoryOrder.indexOf(a.compositeCategory) - categoryOrder.indexOf(b.compositeCategory);
            if (catCompare !== 0) return catCompare;
            return a.status.localeCompare(b.status);
        });


        // 2. Colors
        const basePalette = ["#fb8500", "#7ca2b1ff", "#598392", "#415a77", "#373434ff", "#7d5a50", "#6b4226", "#a2672d", "#582f0e", "#4b3b51",
            "#7e5a83", "#bfa5c9", "#3e2c41", "#e76f51", "#723d46", "#f4a261", "#49bfeeff", "#2a9d8f", "#e9c46a", "#f4a261",
            "#e76f52", "#f87e7eff", "#7c8da2ff", "#0077b6", "#0096c7", "#00b4d8", "#48cae4", "#9ed0f5", "#264653", "#ffc2d1", "#457b9d", "#a8dadc",
            "#ff6f92", "#d8315b", "#ff9671", "#ffc75f", "#f9f871", "#845ec2", "#d65db1", "#ff6f91", "#ff9671", "#ffc75f", "#0081cf", "#ced4da", "#ffbf69",
            "#38a3a5", "#57cc99", "#d6ccc2", "#ffccd5", "#ff8fa3", "#b5ead7", "#c7ecee", "#e0fbfc", "#f1f3f5", "#dfe7fd", "#c3bef0", "#a5a1f0", "#8e9bff",
            "#ffcfd2", "#f1c0e8", "#cfbaf0", "#a3c4f3", "#90dbf4", "#8eecf5", "#b9fbc0", "#faffd1", "#ffffff", "#a3c4f3", "#90dbf4", "#8eecf5", "#b9fbc0",
            "#faffd1", "#90a955", "#f4f1de", "#9fc4f0", "#3d405b", "#81b29a", "#f2cc8f", "#f4f1de", "#e07a5f", "#593d3b", "#81b29a", "#f2cc8f", "#90a955",
            "#b1a7a6", "#c9d6df", "#52616b", "#9d4edd", "#f73859", "#e0aaff", "#7b2cbf", "#e4c1f9", "#81b29a", "#f2cc8f", "#90a955", "#ffafcc", "#cdb4db",
            "#9bf6ff", "#a0c4ff", "#bdb2ff", "#ffc6ff", "#fffffc", "#d0f4de", "#f9f7f7", "#fca311", "#a7c957", "#f08a5d", "#b83b5e", "#718355", "#f08a5d",
            "#b83b5e", "#ffe169", "#538d22", "#5e548e", "#9a8c98", "#c9ada7", "#f2e9e4", "#aad576", "#4a4e69", "#9a8c98", "#c9ada7", "#f2e9e4", "#6d597a",
            "#4a4e67", "#e5c1bd", "#c9ada7", "#355070", "#6c5b7b", "#c06c84", "#f67280", "#f8b195", "#355070", "#6c5b7b", "#c06c84", "#f67280", "#f8b195",
            "#d8e2dc", "#ffe5d9", "#ffcad4", "#f4acb7", "#9d8189", "#b56576", "#fed0bb", "#81b29a", "#f2cc8f", "#90a9565", "#ffcad4", "#f4acb7", "#9d8189",
            "#b56573", "#fed0bb", "#cb997e", "#dee8f4", "#9d8189", "#a5a58d", "#ffe8d6", "#6b705c", "#9f6f38", "#9b8dff"
        ];

        // Assign base color to types
        const typeColors: Record<string, string> = {};

        typeOrder.forEach((t, i) => typeColors[t] = basePalette[i % basePalette.length]);

        // Assign base color to categories (independently for distinction)
        const categoryColors: Record<string, string> = {};
        categoryOrder.forEach((c, i) => categoryColors[c] = basePalette[i % basePalette.length]);

        const withAlpha = (hex: string, alpha: number) => {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        };

        const GREY = "#e2e8f0";

        // 3. Dataset Construction

        // Dataset 0: Status (Outer)
        const dsStatus = {
            label: "Status",
            data: statusSlices.map(s => s.count),
            backgroundColor: statusSlices.map(s => {
                // Specific Status Overrides
                const statusLower = s.status.toLowerCase();
                let baseColor;
                if (statusLower === "active") {
                    baseColor = "#15803d"; // Dark Green
                } else if (
                    statusLower.includes("maintenance") ||
                    statusLower === "under maintenance"
                ) {
                    baseColor = "#f97316"; // Orange
                } else if (
                    statusLower.includes("in storage") ||
                    statusLower === "instorage" ||
                    statusLower === "in-store"
                ) {
                    baseColor = "#2563eb"; // 🔵 Blue for In Storage
                } else {
                    // Inherit color from Category for others
                    baseColor = categoryColors[s.compositeCategory] || "#ccc";
                }


                let active = true;
                if (highlighted) {
                    if (highlighted.level === 'type') {
                        active = categoryMap[s.compositeCategory] === highlighted.key;
                    } else if (highlighted.level === 'category') {
                        active = s.compositeCategory === highlighted.key;
                    }
                }
                return active ? withAlpha(baseColor, 0.8) : GREY;
            }),
            borderWidth: 1,
            borderColor: "#fff"
        };

        // Dataset 1: Categories (Middle)
        const dsCategory = {
            label: "Category",
            data: categoryOrder.map(c => categoryCounts[c]),
            backgroundColor: categoryOrder.map(c => {
                // Use distinct category color
                const base = categoryColors[c] || "#ccc";
                let active = true;
                if (highlighted) {
                    if (highlighted.level === 'type') active = categoryMap[c] === highlighted.key;
                    if (highlighted.level === 'category') {
                        active = c === highlighted.key;
                    }
                }
                return active ? withAlpha(base, 0.55) : GREY;
            }),
            borderWidth: 1,
            borderColor: "#fff"
        };

        // Dataset 2: Types (Inner)
        const dsType = {
            label: "Type",
            data: typeOrder.map(t => typeCounts[t]),
            backgroundColor: typeOrder.map(t => {
                let active = true;
                if (highlighted) {
                    if (highlighted.level === 'type') active = t === highlighted.key;
                    if (highlighted.level === 'category') active = t === categoryMap[highlighted.key];
                }
                return active ? typeColors[t] : GREY;
            }),
            borderWidth: 1,
            borderColor: "#fff"
        };

        const MAX_TOOLTIP_ITEMS = 8;
        const truncateLabel = (value: string, max = 28) => (value.length > max ? `${value.slice(0, max - 3)}...` : value);

        return {
            // Note: labels here are for default tooltips, but we override them. 
            // We pass category names, not composite keys, as labels if needed.
            data: {
                labels: categoryOrder.map(c => categoryNameMap[c]),
                datasets: [dsStatus, dsCategory, dsType]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                onClick: (evt: ChartEvent, elements: ActiveElement[]) => {
                    if (!elements || elements.length === 0) {
                        // Clicked whitespace -> Restore
                        setHighlighted(null);
                        return;
                    }
                    const el = elements[0];
                    const dsIndex = el.datasetIndex;
                    const index = el.index;

                    // Determine what was clicked
                    let key = "";
                    let level: "type" | "category" | "status" = "type";
                    let related = new Set<string>();

                    if (dsIndex === 2) { // Type (Inner)
                        key = typeOrder[index];
                        level = "type";
                    } else if (dsIndex === 1) { // Category (Middle)
                        key = categoryOrder[index]; // composite key
                        level = "category";
                    } else if (dsIndex === 0) { // Status (Outer)
                        const slice = statusSlices[index];
                        key = slice.compositeCategory;
                        level = "category";
                    }

                    setHighlighted({ key, level, related });
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        mode: "nearest" as const,
                        intersect: true,
                        callbacks: {
                            title: (items: any[]) => {
                                if (!items.length) return "";
                                const ctx = items[0];
                                if (ctx.datasetIndex === 2) return typeOrder[ctx.dataIndex]; // Type
                                if (ctx.datasetIndex === 1) return categoryNameMap[categoryOrder[ctx.dataIndex]]; // Category
                                if (ctx.datasetIndex === 0) {
                                    const s = statusSlices[ctx.dataIndex];
                                    return `${categoryNameMap[s.compositeCategory]} - ${s.status}`;
                                }
                                return "";
                            },
                            label: (ctx: any) => {
                                if (ctx.datasetIndex === 2) { // Type
                                    const type = typeOrder[ctx.dataIndex];
                                    const catTotals = typeCategoryTotals[type] || {};
                                    const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
                                    if (!entries.length) return [`${type}: ${ctx.raw}`];

                                    const lines = entries.map(([cat, count]) => `${truncateLabel(cat, 20)}: ${count}`);
                                    if (lines.length > MAX_TOOLTIP_ITEMS) {
                                        const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                                        trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                                        return trimmed;
                                    }
                                    return lines;
                                }
                                if (ctx.datasetIndex === 1) { // Category
                                    const compositeKey = categoryOrder[ctx.dataIndex];
                                    const catName = categoryNameMap[compositeKey];
                                    const items = Object.entries(categoryItems[compositeKey] || {}).sort((a, b) => b[1] - a[1]);
                                    if (!items.length) return [`${catName}: ${ctx.raw}`];

                                    const lines = items.map(([name, count]) => `${truncateLabel(name, 25)}: ${count}`);
                                    if (lines.length > MAX_TOOLTIP_ITEMS) {
                                        const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                                        trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                                        return trimmed;
                                    }
                                    return lines;
                                }
                                if (ctx.datasetIndex === 0) { // Status
                                    const s = statusSlices[ctx.dataIndex];
                                    const items = Object.entries(statusSliceItems[s.id] || {}).sort((a, b) => b[1] - a[1]);
                                    if (!items.length) return [`Count: ${ctx.raw}`];

                                    const lines = items.map(([name, count]) => `${truncateLabel(name, 25)}: ${count}`);
                                    if (lines.length > MAX_TOOLTIP_ITEMS) {
                                        const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                                        trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                                        return trimmed;
                                    }
                                    return lines;
                                }
                                return "";
                            }
                        }
                    }
                }
            },
            logic: { typeOrder, categoryOrder, statusSlices }
        };
    }, [assets, highlighted]);

    const content = (
        <div className="relative h-full w-full flex flex-col">
            <div className="flex items-center justify-between mb-2">
                <div>
                    {!isModalOpen && <h3 className="text-lg font-semibold text-slate-900">Asset Type → Category → Status</h3>}
                    {!isModalOpen && <p className="text-sm text-slate-500">Inner: Types | Middle: Categories | Outer: Status</p>}
                </div>
                <div className="flex gap-2 z-10">
                    <button
                        onClick={(e) => { e.stopPropagation(); setHighlighted(null); }}
                        className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition"
                        title="Restore Default Colors"
                    >
                        <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); setIsModalOpen(!isModalOpen); }}
                        className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition"
                        title={isModalOpen ? "Close" : "Enlarge"}
                    >
                        {isModalOpen ? <X className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            <div className={`relative ${isModalOpen ? "flex-1 min-h-0" : "h-[350px]"}`}>
                {loading ? (
                    <div className="flex h-full items-center justify-center text-slate-400">Loading chart...</div>
                ) : error ? (
                    <div className="flex h-full items-center justify-center text-rose-500">{error}</div>
                ) : assets.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-slate-400">No data available</div>
                ) : (
                    <Pie data={data} options={options} />
                )}
            </div>
        </div>
    );

    if (isModalOpen) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] p-6 flex flex-col">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Asset Distribution Detail</h2>
                    {content}
                </div>
            </div>
        );
    }

    return <div className="h-full">{content}</div>;
}
