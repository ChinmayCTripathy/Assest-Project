"use client";

import { useMemo, useState, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import ReactECharts from "echarts-for-react";
import { Maximize2, RotateCcw, X, ChevronLeft } from "lucide-react";

type AssetLocation = {
  statusBreakdown: {
    active: number;
    maintenance: number;
    inStorage: number;
  };
};

type SimpleAsset = {
  name?: string;
  type?: string;
  category?: string;
  quantity?: number | string;
  status?: string;
  locations?: AssetLocation[];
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
  const [highlighted, setHighlighted] = useState<{ key: string; level: "type" | "category" | "status" | "item"; related: Set<string> } | null>(null);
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

  // 3D Style Helpers
  const hexToRgba = (hex: string, alpha: number) => {
    if (!hex) return "rgba(0,0,0,0)";
    if (hex.startsWith("rgba")) return hex; // Already rgba
    let c = hex.substring(1).split('');
    if (c.length === 3) c = [c[0], c[0], c[1], c[1], c[2], c[2]];
    const n = parseInt(c.join(''), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  };

  const get3DStyle = (color: string) => ({
    color: {
      type: 'linear',
      x: 0, y: 0, x2: 1, y2: 1,
      colorStops: [
        { offset: 0, color: color }, // Base color
        { offset: 1, color: hexToRgba(color, 0.6) }
      ]
    },
    shadowBlur: 10,
    shadowOffsetX: 5,
    shadowOffsetY: 5,
    shadowColor: 'rgba(0,0,0,0.3)',
    borderColor: '#fff',
    borderWidth: 0.5,
    opacity: 1
  });

  const basePalette = ["#fb8500", "#7ca2b1ff", "#598392", "#415a77", "#373434ff", "#7d5a50", "#6b4226", "#a2672d", "#582f0e", "#4b3b51",
    "#7e5a83", "#bfa5c9", "#3e2c41", "#e76f51", "#723d46", "#f4a261", "#49bfeeff", "#2a9d8f", "#e9c46a", "#f4a261",
    "#e76f52", "#f87e7eff", "#7c8da2ff", "#0077b6", "#0096c7", "#00b4d8", "#48cae4", "#9ed0f5", "#264653", "#ffc2d1", "#457b9d", "#a8dadc",
    "#ff6f92", "#d8315b", "#ff9671", "#ffc75f", "#f9f871", "#845ec2", "#d65db1", "#ff6f91", "#ff9671", "#ffc75f", "#0081cf", "#ffbf69",
    "#38a3a5", "#57cc99", "#bc8e60ff", "#ff8fa3", "#1f7e5bff", "#4f772dff", "#c3bef0", "#a5a1f0", "#8e9bff",
    "#ffcfd2", "#f1c0e8", "#cfbaf0", "#a3c4f3", "#0f4274ff", "#8eecf5", "#59e067ff", "#859033ff", "#a3c4f3", "#90dbf4", "#8eecf5", "#b9fbc0",
    "#edf89cff", "#90a955", "#f4f1de", "#9fc4f0", "#3d405b", "#81b29a", "#f2cc8f", "#f4f1de", "#e07a5f", "#593d3b", "#81b29a", "#f2cc8f", "#90a955",
    "#b1a7a6", "#c9d6df", "#52616b", "#9d4edd", "#f73859", "#e0aaff", "#7b2cbf", "#e4c1f9", "#81b29a", "#f2cc8f", "#90a955", "#ffafcc", "#cdb4db",
    "#9bf6ff", "#a0c4ff", "#bdb2ff", "#ffc6ff", "#d0f4de", "#f9f7f7", "#fca311", "#a7c957", "#f08a5d", "#b83b5e", "#718355", "#f08a5d",
    "#b83b5e", "#ffe169", "#538d22", "#5e548e", "#9a8c98", "#c9ada7", "#f2e9e4", "#aad576", "#4a4e69", "#9a8c98", "#c9ada7", "#f2e9e4", "#6d597a",
    "#4a4e67", "#e5c1bd", "#79493eff", "#355070", "#6c5b7b", "#c06c84", "#f67280", "#f8b195", "#355070", "#6c5b7b", "#c06c84", "#f67280", "#f8b195",
    "#32b767ff", "#843f1fff", "#ffcad4", "#f4acb7", "#9d8189", "#b56576", "#fed0bb", "#81b29a", "#f2cc8f", "#90a955", "#ffcad4", "#f4acb7", "#9d8189",
    "#b56573", "#fed0bb", "#cb997e", "#2f74c8ff", "#9d8189", "#a5a58d", "#ffe8d6", "#6b705c", "#9f6f38", "#9b8dff"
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

    // Tooltip Helpers: Build lookups for specific asset names
    const typeAssetList: Record<string, { name: string, qty: number }[]> = {};
    const categoryAssetList: Record<string, { name: string, qty: number }[]> = {};
    const statusAssetList: Record<string, { name: string, qty: number }[]> = {};

    assets.forEach((a) => {
      const type = normalize(a.type, "Other").toLowerCase() === "it assets" ? "IT Asset" : normalize(a.type, "Other");
      const categoryName = normalize(a.category, "Uncategorized");
      const compositeCategory = `${type}:::${categoryName}`;

      // FILTERING: Exclude legacy split assets (those with parentId) if we assume the main asset covers all inventory.
      // Or if this is a "child" record that duplicates inventory already in the main record's 'locations'.
      // Based on user feedback ("64 vs 50"), the main asset (50) accounts for everything. 
      // The extra 14 come from child assets (10 + 4). 
      // We should skip assets that have a 'parentId' property as they are likely legacy splits.
      if ((a as any).parentId) return;

      // Calculate Quantities per Status
      let active = 0, maint = 0, storage = 0;
      if (a.locations && a.locations.length > 0) {
        a.locations.forEach(l => {
          active += (l.statusBreakdown?.active || 0);
          maint += (l.statusBreakdown?.maintenance || 0);
          storage += (l.statusBreakdown?.inStorage || 0);
        });
      } else {
        // Fallback
        const q = normalizeQty(a.quantity);
        const s = normalize(a.status, "Active").toLowerCase();
        if (s.includes("maintenance")) maint = q;
        else if (s.includes("storage")) storage = q;
        else active = q;
      }

      const totalQty = active + maint + storage;

      if (!typeCounts[type]) {
        typeCounts[type] = 0;
        typeOrder.push(type);
      }
      typeCounts[type] += totalQty;

      if (!categoryCounts[compositeCategory]) {
        categoryCounts[compositeCategory] = 0;
        categoryOrder.push(compositeCategory);
        categoryMap[compositeCategory] = type;
        categoryNameMap[compositeCategory] = categoryName;
      }
      categoryCounts[compositeCategory] += totalQty;

      // Helper to add slice
      const addStatus = (statusName: string, count: number) => {
        if (count <= 0) return;
        let slice = statusSlices.find(s => s.compositeCategory === compositeCategory && s.status === statusName);
        if (!slice) {
          slice = { id: `${compositeCategory}_${statusName}`, compositeCategory, status: statusName, count: 0 };
          statusSlices.push(slice);
        }
        slice.count += count;

        // Add to tooltip lists (Aggregate by Name)
        const statusKey = `${compositeCategory}_${statusName}`;
        if (!statusAssetList[statusKey]) statusAssetList[statusKey] = [];

        const existingStatusItem = statusAssetList[statusKey].find(i => i.name === (a.name || "Unnamed Asset"));
        if (existingStatusItem) {
          existingStatusItem.qty += count;
        } else {
          statusAssetList[statusKey].push({ name: a.name || "Unnamed Asset", qty: count });
        }
      };

      addStatus("Active", active);
      addStatus("Maintenance", maint);
      addStatus("In Storage", storage);

      // Add to Type/Category asset lists (Total Qty) - Aggregate by Name
      if (!typeAssetList[type]) typeAssetList[type] = [];
      const existingTypeItem = typeAssetList[type].find(i => i.name === (a.name || "Unnamed Asset"));
      if (existingTypeItem) {
        existingTypeItem.qty += totalQty;
      } else {
        typeAssetList[type].push({ name: a.name || "Unnamed Asset", qty: totalQty });
      }

      if (!categoryAssetList[compositeCategory]) categoryAssetList[compositeCategory] = [];
      const existingCatItem = categoryAssetList[compositeCategory].find(i => i.name === (a.name || "Unnamed Asset"));
      if (existingCatItem) {
        existingCatItem.qty += totalQty;
      } else {
        categoryAssetList[compositeCategory].push({ name: a.name || "Unnamed Asset", qty: totalQty });
      }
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

    // Aggregate by Type -> Categories
    const typeCategoryList: Record<string, { name: string; qty: number }[]> = {};
    categoryOrder.forEach(c => {
      const type = categoryMap[c];
      const count = categoryCounts[c];
      if (!typeCategoryList[type]) typeCategoryList[type] = [];
      typeCategoryList[type].push({ name: categoryNameMap[c], qty: count });
    });
    // Sort breakdowns
    Object.values(typeCategoryList).forEach(list => list.sort((a, b) => b.qty - a.qty));

    // Sort existing Category->Asset list
    Object.values(categoryAssetList).forEach(list => list.sort((a, b) => b.qty - a.qty));

    // BUILD HIERARCHICAL SUNBURST DATA
    const sunburstData: any[] = [];

    typeOrder.forEach(t => {
      const typeColor = typeColors[t];
      const typeSelected = highlighted?.level === 'type' && highlighted.key === t;
      const typeFinalColor = getColor(typeColor, t, 'type');

      const typeNode = {
        name: t,
        value: typeCounts[t],
        itemStyle: get3DStyle(typeFinalColor),
        selected: typeSelected,
        breakdown: typeCategoryList[t] || [],
        children: [] as any[]
      };

      // Find children categories mapping to this type
      const relatedCategories = categoryOrder.filter(c => categoryMap[c] === t);
      relatedCategories.forEach(c => {
        const catColor = categoryColors[c];
        const catSelected = highlighted?.level === 'category' && highlighted.key === c;
        const catFinalColor = getColor(catColor, c, 'category', t);

        const catNode = {
          name: categoryNameMap[c],
          value: categoryCounts[c],
          itemStyle: get3DStyle(catFinalColor),
          selected: catSelected,
          compositeKey: c,
          breakdown: categoryAssetList[c] || [],
          children: [] as any[]
        };

        // Find children statuses mapping to this category
        const relatedStatuses = statusSlices.filter(s => s.compositeCategory === c);
        relatedStatuses.forEach(s => {
          const statusLower = s.status.toLowerCase();
          let baseColor = '#ccc';
          if (statusLower === "active") baseColor = "#15803d";
          else if (statusLower.includes("maintenance") || statusLower === "under maintenance") baseColor = "#f97316";
          else if (statusLower.includes("in storage") || statusLower === "instorage" || statusLower === "in-store") baseColor = "#2563eb";
          else baseColor = categoryColors[c] || "#ccc";

          const statusFinalColor = getColor(baseColor, s.id, 'status', c);

          catNode.children.push({
            name: s.status,
            value: s.count,
            compositeCategory: s.compositeCategory,
            itemStyle: get3DStyle(statusFinalColor)
          });
        });

        typeNode.children.push(catNode);
      });

      sunburstData.push(typeNode);
    });

    const series = [
      {
        type: 'sunburst',
        data: sunburstData,
        radius: isDrillDown ? ['0%', '90%'] : ['0%', '80%'],
        sort: null, // Sort null keeps exact array order
        emphasis: {
          focus: 'ancestor',
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        },
        label: {
          show: false // No labels inside the chart, keeping custom tooltip style
        },
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 1
        },
        levels: [
          {},
          { r0: isDrillDown ? '0%' : '0%', r: isDrillDown ? '40%' : '30%' }, // Type
          { r0: isDrillDown ? '40%' : '30%', r: isDrillDown ? '70%' : '55%' }, // Category
          { r0: isDrillDown ? '70%' : '55%', r: isDrillDown ? '90%' : '80%' }  // Status
        ]
      }
    ];

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: "#fff",
        borderColor: "#ddd", // Will be overridden by formatter logic if needed, or we rely on default box-shadow
        extraCssText: 'box-shadow: 0 4px 12px rgba(0,0,0,0.15); border-radius: 8px; border: 1px solid #eee;',
        textStyle: { color: "#333", fontSize: 13 },
        formatter: (params: any) => {
          const data = params.data;
          if (!data) return ""; // Root or invalid

          // In Sunburst, treePathInfo contains the hierarchical path
          // [0] = root, [1] = type, [2] = category, [3] = status
          const depth = params.treePathInfo ? params.treePathInfo.length - 1 : 1;
          const level = depth === 1 ? 'type' : depth === 2 ? 'category' : 'status';
          const key = data.name;

          if (highlighted) {
            let isActive = true;

            if (level === 'type') {
              if (highlighted.level === 'type') isActive = key === highlighted.key;
              if (highlighted.level === 'category') isActive = key === categoryMap[highlighted.key];
            } else if (level === 'category') {
              const catKey = data.compositeKey;
              if (highlighted.level === 'type') isActive = categoryMap[catKey] === highlighted.key;
              if (highlighted.level === 'category') isActive = catKey === highlighted.key;
            } else if (level === 'status') {
              const catKey = data.compositeCategory;
              if (highlighted.level === 'type') isActive = categoryMap[catKey] === highlighted.key;
              if (highlighted.level === 'category') isActive = catKey === highlighted.key;
            }
            if (!isActive) return '';
          }
          const rawColor = params.color;
          let color = rawColor;
          if (typeof rawColor === 'object' && rawColor.colorStops) {
            color = rawColor.colorStops[0].color;
          }
          // const borderColorStyle = `border-top: 3px solid ${color};`;

          let html = `<div style="padding-top: 2px;">`;
          html += `<div style="font-weight:bold; font-size:14px; margin-bottom:4px; color: #1e293b;">${data.name}</div>`;
          html += `<div style="height: 3px; background-color: ${color}; width: 100%; border-radius: 2px; margin-bottom: 8px;"></div>`;
          html += `Total: <b>${data.value}</b><br/><br/>`;

          if (data.breakdown && data.breakdown.length > 0) {
            html += `<div style="font-size:11px; color: #64748b; line-height: 1.4;">`;
            const top = data.breakdown.slice(0, 6);
            const remaining = data.breakdown.length - 6;

            top.forEach((item: any) => {
              html += `<div style="display:flex; justify-content:space-between;"><span>${item.name}</span> <span style="font-weight:600">${item.qty}</span></div>`;
            });

            if (remaining > 0) {
              html += `<div style="margin-top:2px; font-style:italic;">...and ${remaining} more</div>`;
            }
            html += `</div>`;
          }
          html += `</div>`;
          return html;
        }
      },
      series
    };
  }, [assets, highlighted, isDrillDown]);

  // Remove local definitions in getAssetDetailOption if they exist in file, they will be shadowed or we can remove them.
  // I will just use the outer ones.

  // Let's implement getAssetDetailOption memoized 
  // Let's implement getAssetDetailOption memoized 
  const getAssetDetailOption = (categoryKey: string) => {
    const parts = categoryKey.split(":::");
    const targetType = parts[0];
    const targetCatName = parts[1];

    const categoryAssets = assets.filter(a => {
      // Consistency Check: Skip legacy split assets
      if ((a as any).parentId) return false;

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

      // Calculate Breakdown
      let active = 0, maint = 0, storage = 0;
      if (a.locations && a.locations.length > 0) {
        a.locations.forEach(l => {
          active += (l.statusBreakdown?.active || 0);
          maint += (l.statusBreakdown?.maintenance || 0);
          storage += (l.statusBreakdown?.inStorage || 0);
        });
      } else {
        const q = normalizeQty(a.quantity);
        const s = normalize(a.status, "Active").toLowerCase();
        if (s.includes("maintenance")) maint = q;
        else if (s.includes("storage")) storage = q;
        else active = q;
      }
      const total = active + maint + storage;

      if (!itemsMap[name]) {
        itemsMap[name] = { name, totalQty: 0, statusCounts: {} };
      }

      itemsMap[name].totalQty += total;

      const addCount = (st: string, c: number) => {
        if (!itemsMap[name].statusCounts[st]) itemsMap[name].statusCounts[st] = 0;
        itemsMap[name].statusCounts[st] += c;
      };

      if (active > 0) addCount("Active", active);
      if (maint > 0) addCount("Maintenance", maint);
      if (storage > 0) addCount("In Storage", storage);
    });

    // 2. SORTING (Inner Ring)
    // Sort items by Total Quantity Descending
    const sortedItems = Object.values(itemsMap).sort((a, b) => b.totalQty - a.totalQty);

    // 3. GENERATE SERIES DATA
    const baseColors = ["#3b82f6", "#06b6d4", "#ec4899", "#6366f1", "#64748b", "#8b5cf6", "#eab308", "#14b8a6"];

    const hexToRgba = (hex: string, alpha: number) => {
      let c = hex.substring(1).split('');
      if (c.length === 3) c = [c[0], c[0], c[1], c[1], c[2], c[2]];
      const n = parseInt(c.join(''), 16);
      return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    };

    const get3DStyle = (color: string) => ({
      color: {
        type: 'linear',
        x: 0, y: 0, x2: 1, y2: 1,
        colorStops: [
          { offset: 0, color: color }, // Base color
          { offset: 1, color: hexToRgba(color, 0.6) }
        ]
      },
      shadowBlur: 10,
      shadowOffsetX: 5,
      shadowOffsetY: 5,
      shadowColor: 'rgba(0,0,0,0.3)',
      borderColor: '#fff',
      borderWidth: 0.5,
      opacity: 1
    });

    const getActiveColor = (color: string, name: string) => {
      if (!highlighted) return color;
      // In Asset Drill Down, we treat "Category" drilldown as Item Level
      // because we are showing Items. 
      if (highlighted.level === 'item') {
        return highlighted.key === name ? color : '#e2e8f0';
      }
      return color;
    };

    // Inner Ring: Items
    const itemData = sortedItems.map((item, i) => {
      const baseColor = baseColors[i % baseColors.length];
      const finalColor = getActiveColor(baseColor, item.name);
      return {
        value: item.totalQty,
        name: item.name,
        // Pass stats for tooltip
        stats: item.statusCounts,
        itemStyle: get3DStyle(finalColor)
      };
    });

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

        const finalColor = getActiveColor(color, item.name);

        statusData.push({
          value: count,
          name: status,
          itemName: item.name, // Link to parent
          itemStyle: get3DStyle(finalColor)
        });
      });
    });

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: "rgba(20,25,35,0.95)",
        borderColor: "transparent",
        textStyle: { color: "#fff", fontSize: 13 },
        formatter: (p: any) => {
          // Suppress tooltip if dimmed (Deactivated)
          if (highlighted && highlighted.level === 'item') {
            // For Items (Inner)
            if (p.seriesName === 'Items' && highlighted.key !== p.data.name) return '';
            // For Status (Outer) - linked by itemName
            if (p.seriesName === 'Status' && highlighted.key !== p.data.itemName) return '';
          }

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
    const data = params.data;
    if (!data) return;

    // In Sunburst, treePathInfo contains the hierarchical path
    // [0] = root, [1] = type, [2] = category, [3] = status
    const depth = params.treePathInfo ? params.treePathInfo.length - 1 : 1;
    const level = depth === 1 ? 'type' : depth === 2 ? 'category' : 'status';

    // If Drill Category is Active (Item Level Detail View)
    if (drillCategory) {
      if (params.seriesName === 'Items') {
        const itemName = params.name;
        if (highlighted?.key === itemName && highlighted?.level === 'item') {
          setHighlighted(null);
        } else {
          setHighlighted({ key: itemName, level: 'item', related: new Set() });
        }
      } else if (params.seriesName === 'Status') {
        const itemName = params.data.itemName;
        if (highlighted?.key === itemName && highlighted?.level === 'item') {
          setHighlighted(null);
        } else {
          setHighlighted({ key: itemName, level: 'item', related: new Set() });
        }
      }
      return;
    }

    if (level === 'type') {
      const type = data.name;
      if (highlighted?.key === type && highlighted?.level === 'type') {
        setHighlighted(null);
      } else {
        setHighlighted({ key: type, level: 'type', related: new Set() });
      }
    } else if (level === 'category') {
      const categoryKey = data.compositeKey;
      if (highlighted?.key === categoryKey && highlighted?.level === 'category') {
        setHighlighted(null);
      } else {
        setHighlighted({ key: categoryKey, level: 'category', related: new Set() });
      }
    } else {
      const compCat = data.compositeCategory;
      if (highlighted?.key === compCat && highlighted?.level === 'category') {
        setHighlighted(null);
      } else {
        setHighlighted({ key: compCat, level: 'category', related: new Set() });
      }
    }
  };

  const onChartDblClick = (params: any) => {
    const data = params.data;
    if (!data) return;

    const depth = params.treePathInfo ? params.treePathInfo.length - 1 : 1;
    const level = depth === 1 ? 'type' : depth === 2 ? 'category' : 'status';

    if (!isDrillDown && !drillCategory && level === 'type') {
      setDrillType(data.name);
    } else if (level === 'category') {
      // Allow drilling into Category from Top Level OR from Type Level
      const categoryKey = data.compositeKey; // has "Type:::Category"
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
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] p-6 flex flex-col">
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

                {/* Drilldown Legend - Below Title */}
                {(drillType || drillCategory) && (
                  <div className="flex gap-3 mt-2">
                    <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
                      <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">
                        <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Inner</span>
                        <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">{drillCategory ? "Item" : "Category"}</span>
                      </div>
                    </div>
                    <div className="w-20 h-10 rounded-lg overflow-hidden border border-slate-300 shadow-sm">
                      <div className="h-full bg-gradient-to-t from-[#2563EB] to-white relative">
                        <span className="absolute top-0 w-full text-center text-[12px] font-bold text-slate-800 pt-0.5">Outer</span>
                        <span className="absolute bottom-0 w-full text-center text-[12px] font-bold text-white drop-shadow pb-0.5">Status</span>
                      </div>
                    </div>
                  </div>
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

          <div className="flex-1 bg-slate-50/40 rounded-xl overflow-hidden">
            {drillCategory ? (
              <ReactECharts option={currentOption} style={{ height: '100%', width: '100%' }} onEvents={onEvents} notMerge={true} />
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
