"use client";

import { useMemo } from "react";
import { Card } from "@/app/components/Card";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend } from "chart.js";
import { Line, Pie } from "react-chartjs-2";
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
        categoryTotals: { "No Data": 1 },
        categoryItems: { "No Data": {} as Record<string, number> },
        categoryStatusItems: {} as Record<string, Record<InventoryStatusKey, Record<string, number>>>,
        outerSlices: [] as { category: string; statusKey: InventoryStatusKey; total: number }[],
        data: {
          labels: ["No Data"],
          datasets: [
            {
              label: "Status",
              data: [1],
              backgroundColor: ["#e2e8f0"],
              borderColor: "#ffffff",
              borderWidth: 1,
              hoverOffset: 2,
            },
            {
              label: "Categories",
              data: [1],
              backgroundColor: ["#e2e8f0"],
              borderColor: "#ffffff",
              borderWidth: 1,
              hoverOffset: 2,
            },
          ],
        },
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
        categoryStatusTotals[category] = {
          critical: 0,
          low: 0,
          overstock: 0,
          in_stock: 0,
        };
        categoryStatusItems[category] = {
          critical: {},
          low: {},
          overstock: {},
          in_stock: {},
        };
        categoryOrder.push(category);
      }

      categoryTotals[category] += qty;
      categoryItems[category][name] = (categoryItems[category][name] || 0) + qty;
      categoryStatusTotals[category][statusKey] += qty;
      categoryStatusItems[category][statusKey][name] = (categoryStatusItems[category][statusKey][name] || 0) + qty;
    });

    const categories = [...categoryOrder].sort((a, b) => a.localeCompare(b));
    const baseColors = ["#2563eb", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#0ea5e9", "#facc15"];
    const categoryColors = categories.map((_, idx) => withAlpha(baseColors[idx % baseColors.length], 0.4 + (idx % 3) * 0.12));

    const outerSlices: { category: string; statusKey: InventoryStatusKey; total: number }[] = [];
    categories.forEach((category) => {
      inventoryStatusOrder.forEach((statusKey) => {
        const total = categoryStatusTotals[category]?.[statusKey] || 0;
        if (total > 0) outerSlices.push({ category, statusKey, total });
      });
    });

    return {
      categories,
      categoryTotals,
      categoryItems,
      categoryStatusItems,
      outerSlices,
      data: {
        labels: categories,
        datasets: [
          {
            label: "Status",
            data: outerSlices.map((slice) => slice.total),
            backgroundColor: outerSlices.map((slice) => inventoryStatusColors[slice.statusKey]),
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
            weight: 1,
          },
          {
            label: "Categories",
            data: categories.map((category) => categoryTotals[category] || 0),
            backgroundColor: categoryColors,
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
            weight: 1,
          },
        ],
      },
    };
  }, [inventoryItems]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-700">Stock Status Trend</h3>
        <div className="mt-3 h-[420px] lg:h-[320px] xl:h-[320px]">
          <Line
            data={lineData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "bottom" } },
              scales: { y: { beginAtZero: true } },
            }}
          />
        </div>
      </Card>
      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-700">Stock Distribution by Category</h3>
        <div className="mt-3 h-[420px] lg:h-[320px] xl:h-[320px] flex items-center justify-center">
          <Pie
            data={multiSeries.data}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              cutout: "0%",
              plugins: {
                legend: {
                  position: "right",
                  labels: {
                    generateLabels: (chart) => {
                      const dataset = chart.data.datasets[1];
                      const colors = Array.isArray(dataset?.backgroundColor) ? dataset.backgroundColor : [];
                      return multiSeries.categories.map((label, idx) => ({
                        text: label,
                        fillStyle: colors[idx] || "#e2e8f0",
                        strokeStyle: "#ffffff",
                        lineWidth: 1,
                        hidden: false,
                        index: idx,
                      }));
                    },
                  },
                },
                tooltip: {
                  mode: "nearest",
                  intersect: true,
                  callbacks: {
                    title: (items) => {
                      if (!items?.length) return "";
                      const item = items[0];
                      if (item.datasetIndex === 1) {
                        return multiSeries.categories[item.dataIndex] || "";
                      }
                      const slice = multiSeries.outerSlices[item.dataIndex];
                      if (!slice) return "";
                      return `${slice.category} \u2192 ${inventoryStatusLabels[slice.statusKey]}`;
                    },
                    label: (ctx) => {
                      if (ctx.datasetIndex === 1) {
                        const category = multiSeries.categories[ctx.dataIndex];
                        const total = multiSeries.categoryTotals[category] || 0;
                        const items = Object.entries(multiSeries.categoryItems[category] || {}).sort((a, b) => b[1] - a[1]);
                        const lines = [`Total: ${total}`];
                        items.forEach(([name, qty]) => {
                          lines.push(`${truncateLabel(name, 32)}: ${qty}`);
                        });
                        if (lines.length - 1 > MAX_TOOLTIP_ITEMS) {
                          const trimmed = [lines[0], ...lines.slice(1, MAX_TOOLTIP_ITEMS + 1)];
                          trimmed.push(`+${lines.length - 1 - MAX_TOOLTIP_ITEMS} more`);
                          return trimmed;
                        }
                        return lines;
                      }
                      const slice = multiSeries.outerSlices[ctx.dataIndex];
                      if (!slice) return ["No items"];
                      const items =
                        Object.entries(multiSeries.categoryStatusItems[slice.category]?.[slice.statusKey] || {}).sort((a, b) => b[1] - a[1]) || [];
                      const lines = [`Total: ${slice.total}`];
                      items.forEach(([name, qty]) => {
                        lines.push(`${truncateLabel(name, 32)}: ${qty}`);
                      });
                      if (lines.length - 1 > MAX_TOOLTIP_ITEMS) {
                        const trimmed = [lines[0], ...lines.slice(1, MAX_TOOLTIP_ITEMS + 1)];
                        trimmed.push(`+${lines.length - 1 - MAX_TOOLTIP_ITEMS} more`);
                        return trimmed;
                      }
                      return lines;
                    },
                  },
                },
              },
            }}
          />
        </div>
      </Card>
    </div>
  );
}
