"use client";

import { useMemo, useState, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import ReactECharts from "echarts-for-react";
import { Maximize2, RotateCcw, X, ChevronLeft } from "lucide-react";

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

export interface AssetDistributionChartHandle {
  resetSelection: () => void;
}

const AssetDistributionChart = forwardRef<AssetDistributionChartHandle, AssetDistributionChartProps>(({ assets, loading, error, isDrillDown }, ref) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<{ key: string; level: "type" | "category" | "status"; related: Set<string> } | null>(null);
  const chartRef = useRef<any>(null);
  const [drillType, setDrillType] = useState<string | null>(null);
  const [drillCategory, setDrillCategory] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    resetSelection: () => {
      setHighlighted(null);
      setDrillCategory(null);
      setDrillType(null);
    }
  }));

  // Auto open modal when multiple drill types are set
  useEffect(() => {
    if (drillType || drillCategory) {
      setIsModalOpen(true);
    }
  }, [drillType, drillCategory]);

  const lastClickRef = useRef<number>(0);
  const childChartRef = useRef<AssetDistributionChartHandle>(null);

  const normalize = (str: any, fallback = "") => String(str || "").trim() || fallback;
  const normalizeQty = (val: any) => { const n = Number(val); return n > 0 ? n : 1; };

  // ... (Lines 49-71 same as original: Palette & stableColor)
  // Re-inserting stableColor/basePalette logic if needed or assuming they persist if outside this block. 
  // Wait, I am replacing the block including them if I start from line 27? 
  // The user instruction says "Add getAssetDetailOption...". 
  // Let me replace the specific state and effect hooks first, then add the helper method separately or inside the component body.
  // Ideally I should replace the component body parts.



  // ... (Lines 392-472: onEvents, content render)
  // We need to inject the drillCategory check in the Modal render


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
    "#d8e2dc", "#ffe5d9", "#ffcad4", "#f4acb7", "#9d8189", "#b56576", "#fed0bb", "#81b29a", "#f2cc8f", "#90a955", "#ffcad4", "#f4acb7", "#9d8189",
    "#b56573", "#fed0bb", "#cb997e", "#dee8f4", "#9d8189", "#a5a58d", "#ffe8d6", "#6b705c", "#9f6f38", "#9b8dff"
  ];

  const stableColor = (key: string) => {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = key.charCodeAt(i) + ((hash << 5) - hash);
    }
    return basePalette[Math.abs(hash) % basePalette.length];
  };

  const getOption = useMemo(() => {
    // 2. PROCESS DATA HIERARCHY
    const typeCounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};
    const categoryMap: Record<string, string> = {};
    const categoryNameMap: Record<string, string> = {};
    const statusSlices: { id: string; compositeCategory: string; status: string; count: number }[] = [];

    const typeOrder: string[] = [];
    const categoryOrder: string[] = [];

    assets.forEach((a) => {
      const type = normalize(a.type, "Other").toLowerCase() === "it assets" ? "IT Asset" : normalize(a.type, "Other");
      const categoryName = normalize(a.category, "Uncategorized");
      const status = normalize(a.status, "Active");
      const qty = normalizeQty(a.quantity);
      const compositeCategory = `${type}:::${categoryName}`;

      if (!typeCounts[type]) {
        typeCounts[type] = 0;
        typeOrder.push(type);
      }
      typeCounts[type] += qty;

      if (!categoryCounts[compositeCategory]) {
        categoryCounts[compositeCategory] = 0;
        categoryOrder.push(compositeCategory);
        categoryMap[compositeCategory] = type;
        categoryNameMap[compositeCategory] = categoryName;
      }
      categoryCounts[compositeCategory] += qty;

      let slice = statusSlices.find((s) => s.compositeCategory === compositeCategory && s.status === status);
      if (!slice) {
        slice = { id: `${compositeCategory}_${status}`, compositeCategory, status, count: 0 };
        statusSlices.push(slice);
      }
      slice.count += qty;
    });

    // Tooltip Helpers: Build lookups for specific asset names
    const typeAssetList: Record<string, { name: string, qty: number }[]> = {};
    const categoryAssetList: Record<string, { name: string, qty: number }[]> = {};
    const statusAssetList: Record<string, { name: string, qty: number }[]> = {};

    assets.forEach((a) => {
      const type = normalize(a.type, "Other").toLowerCase() === "it assets" ? "IT Asset" : normalize(a.type, "Other");
      const categoryName = normalize(a.category, "Uncategorized");
      const compositeCategory = `${type}:::${categoryName}`;
      const name = a.name || "Unnamed Asset";
      const qty = normalizeQty(a.quantity);
      const status = normalize(a.status, "Active");
      const statusKey = `${compositeCategory}_${status}`;

      if (!typeAssetList[type]) typeAssetList[type] = [];
      typeAssetList[type].push({ name, qty });

      if (!categoryAssetList[compositeCategory]) categoryAssetList[compositeCategory] = [];
      categoryAssetList[compositeCategory].push({ name, qty });

      if (!statusAssetList[statusKey]) statusAssetList[statusKey] = [];
      statusAssetList[statusKey].push({ name, qty });
    });

    typeOrder.sort((a, b) => (typeCounts[b] - typeCounts[a]) || a.localeCompare(b));

    categoryOrder.sort((a, b) => {
      const typeIndexA = typeOrder.indexOf(categoryMap[a]);
      const typeIndexB = typeOrder.indexOf(categoryMap[b]);
      if (typeIndexA !== typeIndexB) return typeIndexA - typeIndexB;
      return (categoryCounts[b] - categoryCounts[a]) || categoryNameMap[a].localeCompare(categoryNameMap[b]);
    });

    statusSlices.sort((a, b) => {
      const catA = categoryOrder.indexOf(a.compositeCategory);
      const catB = categoryOrder.indexOf(b.compositeCategory);
      if (catA !== catB) return catA - catB;
      return a.status.localeCompare(b.status);
    });

    const typeColors: Record<string, string> = {};
    typeOrder.forEach(t => typeColors[t] = stableColor(t));
    const categoryColors: Record<string, string> = {};
    categoryOrder.forEach(c => categoryColors[c] = stableColor(c));

    const getColor = (color: string, key: string, level: string, relatedKey?: string) => {
      if (!highlighted) return color;
      let isActive = false;
      if (highlighted.level === 'type') {
        if (level === 'type') isActive = key === highlighted.key;
        if (level === 'category') isActive = relatedKey === highlighted.key;
        if (level === 'status') isActive = !!(relatedKey && categoryMap[relatedKey] === highlighted.key);
      } else if (highlighted.level === 'category') {
        if (level === 'type') isActive = key === categoryMap[highlighted.key];
        if (level === 'category') isActive = key === highlighted.key;
        if (level === 'status') isActive = relatedKey === highlighted.key;
      }

      return isActive ? color : '#e2e8f0';
    };

    const commonPieConfig = {
      type: 'pie',
      selectedMode: false, // Controlled by state 'selected' property in data
      center: ['50%', '50%'], // Centered
      label: { show: false }, // No labels inside sections as requested
      emphasis: {
        scale: true,
        scaleSize: 15,
        itemStyle: {
          shadowBlur: 0,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      },
      itemStyle: {
        borderColor: 'transparent',
        // THE GLOW EFFECT implementation in ECharts
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        // We set shadowColor per data item below to match its own color[];
      }
    };

    const series = [];

    // Inner Ring: TYPE
    if (!isDrillDown) {
      series.push({
        ...commonPieConfig,
        name: 'Type',
        radius: ['0%', '30%'],
        data: typeOrder.map(t => {
          const color = typeColors[t];
          const isSelected = highlighted?.level === 'type' && highlighted.key === t;
          return {
            value: typeCounts[t],
            name: t,
            selected: isSelected,
            itemStyle: {
              color: getColor(color, t, 'type'),
              shadowColor: getColor(color, t, 'type')
            }
          };
        })
      });
    }

    // Middle Ring: CATEGORY
    const categoryData = categoryOrder.map(c => {
      const color = categoryColors[c];
      const isSelected = highlighted?.level === 'category' && highlighted.key === c;
      return {
        value: categoryCounts[c],
        name: categoryNameMap[c],
        compositeKey: c,
        selected: isSelected,
        itemStyle: {
          color: getColor(color, c, 'category', categoryMap[c]),
          shadowColor: getColor(color, c, 'category', categoryMap[c])
        }
      };
    });

    series.push({
      ...commonPieConfig,
      name: 'Category',
      radius: isDrillDown ? ['0%', '45%'] : ['30%', '55%'],
      data: categoryData
    });

    // Outer Ring: STATUS
    const statusData = statusSlices.map(s => {
      const statusLower = s.status.toLowerCase();
      let color = '#ccc';
      if (statusLower === "active") color = "#15803d";
      else if (statusLower.includes("maintenance") || statusLower === "under maintenance") color = "#f97316";
      else if (statusLower.includes("in storage") || statusLower === "instorage" || statusLower === "in-store") color = "#2563eb";
      else color = categoryColors[s.compositeCategory] || "#ccc";

      return {
        value: s.count,
        name: s.status,
        compositeCategory: s.compositeCategory,
        itemStyle: {
          color: getColor(color, s.id, 'status', s.compositeCategory),
          shadowColor: getColor(color, s.id, 'status', s.compositeCategory)
        }
      };
    });

    series.push({
      ...commonPieConfig,
      name: 'Status',
      radius: isDrillDown ? ['45%', '70%'] : ['55%', '80%'],
      data: statusData
    });

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const data = params.data;

          if (params.seriesName === 'Type') {
            const typeName = data.name;
            // Show categories under this type
            // We need to re-scan categoryMap or filter categoryOrder
            const associatedCats = categoryOrder.filter(c => categoryMap[c] === typeName);
            const list = associatedCats.map(c => ({ name: categoryNameMap[c], qty: categoryCounts[c] }));
            list.sort((a, b) => b.qty - a.qty);

            const top = list.slice(0, 5);
            const rem = list.length - 5;

            let html = `<div style="font-weight:bold;margin-bottom:4px;">${typeName}</div>`;
            html += `Total assets: <b>${data.value}</b><br/><br/>`;
            html += `<div style="font-size:11px;opacity:0.9;">`;
            top.forEach(x => html += `${x.name}: ${x.qty}<br/>`);
            if (rem > 0) html += `<i>...and ${rem} more</i>`;
            html += `</div>`;
            return html;
          }

          if (params.seriesName === 'Category') {
            const compKey = data.compositeKey;
            const assetsInCat = categoryAssetList[compKey] || [];
            // assetsInCat is not aggregated by name yet, it is list of all asset items.
            // If many assets act have same name, we might want to aggregate them?
            // Assuming individual assets are unique enough or we just list them.
            // Wait, assets array is flat list. If have 50 "Laptop" entries, we should aggregate?
            // Let's aggregate by name just in case.
            const agg: Record<string, number> = {};
            assetsInCat.forEach(x => {
              agg[x.name] = (agg[x.name] || 0) + x.qty;
            });
            const sorted = Object.entries(agg).map(([n, q]) => ({ name: n, qty: q })).sort((a, b) => b.qty - a.qty);

            const top = sorted.slice(0, 5);
            const rem = sorted.length - 5;

            let html = `<div style="font-weight:bold;margin-bottom:4px;">${data.name}</div>`;
            html += `Total: <b>${data.value}</b><br/><br/>`;
            html += `<div style="font-size:11px;opacity:0.9;">`;
            top.forEach(x => html += `${x.name}: ${x.qty}<br/>`);
            if (rem > 0) html += `<i>...and ${rem} more</i>`;
            html += `</div>`;
            return html;
          }

          if (params.seriesName === 'Status') {
            const compKey = data.compositeCategory;
            const statusKey = `${compKey}_${data.name}`; // data.name is Status Name
            const assetsInStatus = statusAssetList[statusKey] || [];

            const agg: Record<string, number> = {};
            assetsInStatus.forEach(x => {
              agg[x.name] = (agg[x.name] || 0) + x.qty;
            });
            const sorted = Object.entries(agg).map(([n, q]) => ({ name: n, qty: q })).sort((a, b) => b.qty - a.qty);

            const top = sorted.slice(0, 5);
            const rem = sorted.length - 5;

            let html = `<div style="font-weight:bold;margin-bottom:4px;">${data.name}</div>`;
            html += `<span style="font-size:11px;color:#ccc">${categoryNameMap[compKey]}</span><br/>`;
            html += `Count: <b>${data.value}</b><br/><br/>`;
            html += `<div style="font-size:11px;opacity:0.9;">`;
            top.forEach(x => html += `${x.name}: ${x.qty}<br/>`);
            if (rem > 0) html += `<i>...and ${rem} more</i>`;
            html += `</div>`;
            return html;
          }

          return `${data.name}<br/>Count: ${data.value}`;
        }
      },
      series
    };

  }, [assets, highlighted, isDrillDown]);

  // Let's implement getAssetDetailOption memoized 
  // Let's implement getAssetDetailOption memoized 
  const getAssetDetailOption = (categoryKey: string) => {
    const parts = categoryKey.split(":::");
    const targetType = parts[0];
    const targetCatName = parts[1];

    const categoryAssets = assets.filter(a => {
      const type = normalize(a.type, "Other").toLowerCase() === "it assets" ? "IT Asset" : normalize(a.type, "Other");
      const cat = normalize(a.category, "Uncategorized");
      return type === targetType && cat === targetCatName;
    });

    if (categoryAssets.length === 0) return { title: { text: "No Data", left: 'center', top: 'center' } };

    // 1. DATA PROCESSING
    // Aggregate by Item Name -> Statuses
    type ItemStats = { name: string; totalQty: number; statusCounts: Record<string, number> };
    const itemsMap: Record<string, ItemStats> = {};

    categoryAssets.forEach(a => {
      const name = a.name || "Unnamed";
      const qty = normalizeQty(a.quantity);
      const status = normalize(a.status, "Active");

      if (!itemsMap[name]) {
        itemsMap[name] = { name, totalQty: 0, statusCounts: {} };
      }

      itemsMap[name].totalQty += qty;

      if (!itemsMap[name].statusCounts[status]) {
        itemsMap[name].statusCounts[status] = 0;
      }
      itemsMap[name].statusCounts[status] += qty;
    });

    // 2. SORTING (Inner Ring)
    // Sort items by Total Quantity Descending
    const sortedItems = Object.values(itemsMap).sort((a, b) => b.totalQty - a.totalQty);

    // 3. GENERATE SERIES DATA
    const baseColors = ["#3b82f6", "#06b6d4", "#ec4899", "#6366f1", "#64748b", "#8b5cf6", "#eab308", "#14b8a6"];

    // Inner Ring: Items
    const itemData = sortedItems.map((item, i) => ({
      value: item.totalQty,
      name: item.name,
      // Pass stats for tooltip
      stats: item.statusCounts,
      itemStyle: {
        color: baseColors[i % baseColors.length],
        shadowBlur: 0
      }
    }));

    // Outer Ring: Statuses (Flattened but Ordered by Item)
    // To ensure alignment, we iterate through the SORTED items and add their status slices in order.
    const statusData: any[] = [];

    sortedItems.forEach((item) => {
      // Sort statuses for this item (optional, but good for consistency)
      const itemStatuses = Object.entries(item.statusCounts).sort((a, b) => b[1] - a[1]);

      itemStatuses.forEach(([status, count]) => {
        const statusLower = status.toLowerCase();
        let color = '#ccc';
        if (statusLower === "active") color = "#15803d";
        else if (statusLower.includes("maintenance")) color = "#f97316";
        else if (statusLower.includes("storage")) color = "#2563eb";
        else if (statusLower.includes("overstock")) color = "#b91c1c"; // Added Overstock specific color
        else if (statusLower.includes("low stock")) color = "#ef4444"; // Added Low Stock specific color
        else color = "#94a3b8"; // Default

        statusData.push({
          value: count,
          name: status,
          itemName: item.name, // Link to parent
          itemStyle: { color, shadowBlur: 0, borderColor: '#fff', borderWidth: 1 }
        });
      });
    });

    return {
      tooltip: {
        trigger: 'item',
        formatter: (p: any) => {
          const data = p.data;
          // Inner Ring Tooltip
          if (p.seriesName === 'Items') {
            const stats = data.stats || {};
            const breakdown = Object.entries(stats).map(([s, c]) => `${s}: ${c}`).join('<br/>');
            return `<div style="font-weight:bold">${data.name}</div>
                     Total: ${data.value}<br/>
                     <hr style="margin:4px 0;opacity:0.2"/>
                     <div style="font-size:11px">${breakdown}</div>`;
          }
          // Outer Ring Tooltip
          return `<div style="font-weight:bold">${data.name}</div>
                  <div style="font-size:11px;color:#ccc">${data.itemName}</div>
                  Count: ${data.value}`;
        }
      },
      series: [
        {
          name: 'Items',
          type: 'pie',
          radius: ['0%', '55%'],
          center: ['50%', '50%'],
          data: itemData,
          itemStyle: { borderColor: '#fff', borderWidth: 1 },
          label: { show: false }
        },
        {
          name: 'Status',
          type: 'pie',
          radius: ['55%', '90%'],
          center: ['50%', '50%'],
          data: statusData,
          itemStyle: { borderColor: '#fff', borderWidth: 1 },
          label: { show: false }
        }
      ]
    };
  };

  const currentOption = useMemo(() => {
    if (drillCategory) return getAssetDetailOption(drillCategory);
    return getOption;
  }, [drillCategory, getOption]);

  // Handle Clicks
  const onChartClick = (params: any) => {
    lastClickRef.current = Date.now();
    if (params.seriesName === 'Type') {
      const type = params.name;
      if (highlighted?.key === type && highlighted?.level === 'type') {
        setHighlighted(null);
      } else {
        setHighlighted({ key: type, level: 'type', related: new Set() });
      }
    } else if (params.seriesName === 'Category') {
      const categoryKey = params.data.compositeKey;
      if (highlighted?.key === categoryKey && highlighted?.level === 'category') {
        setHighlighted(null);
      } else {
        setHighlighted({ key: categoryKey, level: 'category', related: new Set() });
      }
    } else {
      const compCat = params.data.compositeCategory;
      if (highlighted?.key === compCat && highlighted?.level === 'category') {
        setHighlighted(null);
      } else {
        setHighlighted({ key: compCat, level: 'category', related: new Set() });
      }
    }
  };

  const onChartDblClick = (params: any) => {
    if (!isDrillDown && !drillCategory && params.seriesName === 'Type') {
      setDrillType(params.name);
    } else if (params.seriesName === 'Category') {
      // Allow drilling into Category from Top Level OR from Type Level
      const categoryKey = params.data.compositeKey; // has "Type:::Category"
      setDrillCategory(categoryKey);
    }
  };

  const onEvents = {
    'click': onChartClick,
    'dblclick': onChartDblClick
  };

  const content = (
    <div className="relative h-full w-full flex flex-col">
      {!isDrillDown && !isModalOpen && (
        <div className="text-center font-bold text-slate-700 mb-4 text-sm">Asset Distribution Chart</div>
      )}
      {!isDrillDown && (
        <div className="flex items-center justify-between mb-2">
          <div className="flex gap-5">
            <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
              <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">
                <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Inner</span>
                <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">Type</span>
              </div>
            </div>
            <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
              <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">
                <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Middle</span>
                <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">Category</span>
              </div>
            </div>
            <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
              <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">
                <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Outer</span>
                <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">Status</span>
              </div>
            </div>
          </div>
          {!isModalOpen && (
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
          )}
        </div>
      )}

      <div
        className={`relative ${isModalOpen ? "flex-1 min-h-0" : "h-[350px]"} drop-shadow-xl`}
        onClick={(e) => {
          const now = Date.now();
          if (now - lastClickRef.current > 200) {
            setHighlighted(null);
          }
        }}
      >
        {loading ? (
          <div className="flex h-full items-center justify-center text-slate-400">Loading chart...</div>
        ) : error ? (
          <div className="flex h-full items-center justify-center text-rose-500">{error}</div>
        ) : assets.length === 0 ? (
          <div className="flex h-full items-center justify-center text-slate-400">No data available</div>
        ) : (
          <ReactECharts
            ref={chartRef}
            option={getOption}
            style={{ height: '100%', width: '100%' }}
            onEvents={onEvents}
          />
        )}
      </div>
    </div>
  );

  if (isModalOpen) {
    const isCategoryLevel = !!drillCategory;
    const title = isCategoryLevel ? `${drillCategory?.split(':::')[1]} Details`
      : (drillType ? `${drillType} Details` : "Asset Distribution Detail");

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-4">
              {(drillType || drillCategory) && (
                <button
                  onClick={() => {
                    if (drillCategory) setDrillCategory(null);
                    else setDrillType(null);
                  }}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Back"
                >
                  <ChevronLeft size={24} />
                </button>
              )}

              <div className="flex flex-col gap-0.5">
                <h2 className="text-xl font-bold text-slate-900">
                  {title}
                </h2>
                {(!drillType && !drillCategory) && (
                  <p className="text-sm text-slate-500">Overall Asset Distribution</p>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  if (childChartRef.current) {
                    childChartRef.current.resetSelection();
                  } else {
                    setHighlighted(null);
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                title="Reset Selection"
              >
                <RotateCcw size={16} /> Restore
              </button>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setDrillType(null);
                  setDrillCategory(null);
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                title="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto">
            {drillCategory ? (
              <ReactECharts option={currentOption} style={{ height: '100%', width: '100%' }} />
            ) : (
              drillType
                ? <AssetDistributionChart ref={childChartRef} assets={assets.filter(a => normalize(a.type) === drillType)} isDrillDown={true} />
                : content
            )}
          </div>
        </div>
      </div>
    );
  }

  return <div className="h-full">{content}</div>;
});

AssetDistributionChart.displayName = "AssetDistributionChart";

export default AssetDistributionChart;
