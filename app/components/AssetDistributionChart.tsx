"use client";

import { useMemo, useState, useRef, useEffect } from "react";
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
    isDrillDown?: boolean;
}

export default function AssetDistributionChart({ assets, loading, error, isDrillDown }: AssetDistributionChartProps) {
    const isDrill = !!isDrillDown; 
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [highlighted, setHighlighted] = useState<{ key: string; level: "type" | "category" | "status"; related: Set<string> } | null>(null);
    const chartRef = useRef<any>(null);
    const [drillType, setDrillType] = useState<string | null>(null);
    // Auto open modal when drillType is set via double-click
useEffect(() => {
    if (drillType) {
        setIsModalOpen(true);
    }
}, [drillType]);
    const lastClickRef = useRef<number>(0);
    const [drillCategory, setDrillCategory] = useState<string | null>(null);
const [drillAsset, setDrillAsset] = useState<string | null>(null);

    const normalize = (str: any, fallback = "") => String(str || "").trim() || fallback;
    const normalizeQty = (val: any) => { const n = Number(val); return n > 0 ? n : 1; };
    const statusSliceItems: Record<string, Record<string, number>> = {};
    // ASSET RING BUCKETS
const assetSlices: {
  id: string;
  compositeCategory: string;
  name: string;
  count: number;
}[] = [];

const assetSliceItems: Record<string, Record<string, number>> = {};

    
    const getDrilldownChart = () => {
  if (!drillType) return null;
  const filtered = assets.filter(a => normalize(a.type) === drillType);
  return <AssetDistributionChart assets={filtered} />;
};

    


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

        // Assign stable deterministic colors (won't change in drilldown)
const stableColor = (key: string) => {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  return basePalette[Math.abs(hash) % basePalette.length];
};

const typeColors: Record<string, string> = {};
typeOrder.forEach(t => typeColors[t] = stableColor(t));

const categoryColors: Record<string, string> = {};
categoryOrder.forEach(c => categoryColors[c] = stableColor(c));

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
                    baseColor = "#2563eb"; //  Blue for In Storage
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
        const datasets = isDrillDown
  ? [dsStatus, dsCategory]          // Drilldown → 2 rings
  : [dsStatus, dsCategory, dsType]; // Normal → 3 rings

        return {
            // Note: labels here are for default tooltips, but we override them. 
            // We pass category names, not composite keys, as labels if needed.
            data: {
  labels: categoryOrder.map(c => categoryNameMap[c]),
  datasets
},

            options: {
                responsive: true,
                maintainAspectRatio: false,
onClick: (evt: ChartEvent, elements: ActiveElement[]) => {
    const now = Date.now();

    if (!elements.length) {
        // Clicked on empty space → clear highlight + reset double-click timer
        setHighlighted(null);
        lastClickRef.current = 0;     // reset so next click isn't seen as double
        return;
    }

    const isDouble = now - lastClickRef.current < 300;
    lastClickRef.current = now;

    const el = elements[0];

    if (el.datasetIndex === 2) {
        const type = logic.typeOrder[el.index];

        if (isDouble) {
            setDrillType(type);
            return;
        }

        setHighlighted({ key: type, level: "type", related: new Set() });
        return;
    }

    if (el.datasetIndex === 1) {
        const category = logic.categoryOrder[el.index];

        if (isDouble) {
            setDrillCategory(category);
            return;
        }

        setHighlighted({ key: category, level: "category", related: new Set() });
        return;
    }

    setHighlighted(null);
},



                plugins: {
                    legend: { display: false },
tooltip: {
  mode: "nearest" as const,
  intersect: true,
  displayColors: true,

  // ❌ Disable tooltip on grey slices
  filter: (ctx: any) => {
    return ctx.dataset.backgroundColor?.[ctx.dataIndex] !== "#e2e8f0";
  },

  callbacks: {

    title: () => "",

    labelColor: (ctx: any) => ({
      borderColor: ctx.dataset.backgroundColor[ctx.dataIndex],
      backgroundColor: ctx.dataset.backgroundColor[ctx.dataIndex]
    }),

    label: (ctx: any) => {

      if (ctx.datasetIndex === 2) {
        const type = logic.typeOrder[ctx.dataIndex];
        const cats = typeCategoryTotals[type] || {};
        return [type, ...Object.entries(cats).map(([c, v]) => `   ${c}: ${v}`)];
      }

      if (ctx.datasetIndex === 1) {
        const cat = categoryNameMap[logic.categoryOrder[ctx.dataIndex]];
        const items = categoryItems[logic.categoryOrder[ctx.dataIndex]] || {};
        return [cat, ...Object.entries(items).map(([n, v]) => `   ${n}: ${v}`)];
      }

      if (ctx.datasetIndex === 0) {
        const status = logic.statusSlices[ctx.dataIndex].status;
        const items = statusSliceItems[logic.statusSlices[ctx.dataIndex].id] || {};
        return [status, ...Object.entries(items).map(([n, v]) => `   ${n}: ${v}`)];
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
                <div className="flex gap-5">

      {/* INNER */}
      {/* INNER – hide during drilldown */}
{!isDrillDown && (
  <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
    <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">
      <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">
        Inner
      </span>
      <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">
        Type
      </span>
    </div>
  </div>
)}


      {/* MIDDLE */}
      <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
        <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">

          <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">
  {isDrillDown ? "Inner" : "Middle"}
</span>


          <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">
            Category
          </span>

        </div>
      </div>

      {/* OUTER */}
      <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
        <div className="h-full bg-gradient-to-t from-[#2563EB] to-white (#FFFFFF) relative">

          <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">
            Outer
          </span>

          <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">
            Status
          </span>

        </div>
      </div>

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

        {/* HEADER */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold text-slate-900">
              {drillType ? drillType : "Asset Distribution Detail"}
            </h2>
            <p className="text-sm text-slate-500">
              {drillType ? "Category & Status Distribution" : "Overall Asset Distribution"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Back button only in drilldown */}
            {drillType && (
  <button
    onClick={() => setDrillType(null)}
    className="text-2xl font-bold text-slate-700 hover:text-slate-900 p-0"
    title="Back"
  >
    &lt; {/* Back arrow */}
  </button>
)}

          </div>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-auto">
          {drillType
            ? (
              // Drilldown chart without Type ring
              <AssetDistributionChart
                assets={assets.filter(a => normalize(a.type) === drillType)}
                isDrillDown={true}
              />
            )
            : content
          }
        </div>

      </div>
    </div>
  );
}



    return <div className="h-full">{content}</div>;
}
