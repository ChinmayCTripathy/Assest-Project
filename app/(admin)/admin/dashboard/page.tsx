"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import KpiStat from "@/app/components/KpiStat";
import PageHeader from "@/app/components/PageHeader";
import StockDashboardCharts from "@/app/components/StockDashboardCharts";
import { inventoryStatusColors, inventoryStatusLabels } from "@/app/lib/inventoryStatus";
import { Warehouse, LineChart, Wrench, FileText, Bot, Settings as SettingsIcon } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, BarElement } from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);

type SimpleAsset = {
  name?: string;
  type?: string;
  category?: string;
  quantity?: number | string;
  status?: string;
};
type InventoryItem = { name?: string; category?: string; quantity?: number | string; status?: string };

export default function AdminDashboardPage() {
  const apiBase = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
  const [role, setRole] = useState<"admin" | "warehouse" | "auditor">("admin");
  const [kpis, setKpis] = useState({
    totalAssets: 0,
    assetValue: 0,
    inventoryValue: 0,
    lowStock: 0,
    expiry: 0,
    amc: { total: 0, active: 0, expiring: 0, expired: 0 },
  });
  const [inventoryTotals, setInventoryTotals] = useState({ totalItems: 0, lowStock: 0, overstock: 0, stockValue: 0 });
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [expiryCount, setExpiryCount] = useState(0);
  const [details, setDetails] = useState<{ categoryDistribution: { label: string; value: number }[]; trend: { label: string; value: number }[] }>({
    categoryDistribution: [],
    trend: [],
  });
  const [inventoryTrend, setInventoryTrend] = useState<
    { month: string; inStock: number; lowStock: number; overstock: number; critical?: number }[]
  >([]);
  const [inventoryCategoryCounts, setInventoryCategoryCounts] = useState<{ label: string; value: number }[]>([]);
  const [typeCategoryAssets, setTypeCategoryAssets] = useState<SimpleAsset[]>([]);
  const [typeCategoryLoading, setTypeCategoryLoading] = useState(false);
  const [typeCategoryError, setTypeCategoryError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored =
      sessionStorage.getItem("userRole") || (typeof window !== "undefined" ? localStorage.getItem("userRole") : null);
    if (stored === "warehouse" || stored === "auditor") setRole(stored);
    else setRole("admin");
    const load = async () => {
      try {
        const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
        const level = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel");
        const district = sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict");
        const block = sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock");
        if (level) headers["x-user-level"] = level;
        if (district) headers["x-user-district"] = district;
        if (block) headers["x-user-block"] = block;
        const res = await fetch(`${apiBase}/kpis`, { headers });
        if (!res.ok) throw new Error("Failed to load KPIs");
        const data = await res.json();
        setKpis({
          totalAssets: data?.assets?.total || 0,
          assetValue: data?.assets?.totalValue || 0,
          inventoryValue: data?.inventory?.totalValue || 0,
          lowStock: data?.inventory?.lowStock || 0,
          expiry: data?.expiry?.total || 0,
          amc: data?.amc || { total: 0, active: 0, expiring: 0, expired: 0 },
        });
        const detailRes = await fetch(`${apiBase}/kpis/details`, { headers });
        if (detailRes.ok) {
          const detailData = await detailRes.json();
          setDetails({
            categoryDistribution: detailData?.categoryDistribution || [],
            trend: detailData?.trend || [],
          });
        }
        setTypeCategoryLoading(true);
        setTypeCategoryError(null);
        const assetsRes = await fetch(`${apiBase}/assets/admin-list`, { headers });
        if (assetsRes.ok) {
          const assetsJson = await assetsRes.json();
          setTypeCategoryAssets(Array.isArray(assetsJson) ? assetsJson : []);
        } else {
          setTypeCategoryAssets([]);
          setTypeCategoryError("Failed to load assets.");
        }
        setTypeCategoryLoading(false);
        const inventoryRes = await fetch(`${apiBase}/inventory/stock-dashboard`, { headers });
        if (inventoryRes.ok) {
          const inventoryData = await inventoryRes.json();
          setInventoryTrend(inventoryData?.stockStatusTrend || []);
          setInventoryCategoryCounts(inventoryData?.categoryCounts || []);
          setInventoryTotals({
            totalItems: inventoryData?.totals?.totalItems || 0,
            lowStock: inventoryData?.totals?.lowStock || 0,
            overstock: inventoryData?.totals?.overstock || 0,
            stockValue: inventoryData?.totals?.stockValue || 0,
          });
        }
        const warehouseRes = await fetch(`${apiBase}/inventory/warehouse`, { headers });
        if (warehouseRes.ok) {
          const warehouseData = await warehouseRes.json();
          setInventoryItems(Array.isArray(warehouseData) ? warehouseData : []);
        }
        const expiryRes = await fetch(`${apiBase}/inventory/expiry-alerts`, { headers });
        if (expiryRes.ok) {
          const expiryData = await expiryRes.json();
          setExpiryCount(expiryData?.items?.length || 0);
        }
      } catch (err) {
        console.error(err);
        setTypeCategoryLoading(false);
        setTypeCategoryError(err instanceof Error ? err.message : "Failed to load assets.");
      }
    };
    load();
  }, []);

  const formattedValue = (val: number) => {
    if (!val) return "₹0";
    const crore = 10000000;
    const lakh = 100000;
    if (val >= crore) return `₹${(val / crore).toFixed(1)} Cr`;
    if (val >= lakh) return `₹${(val / lakh).toFixed(1)} L`;
    return `₹${val.toLocaleString("en-IN")}`;
  };

  const kpiCards =
    role === "warehouse"
      ? [
          { label: "Low Stock Alerts", value: kpis.lowStock, href: "/admin/inventory/low-stock-alerts" },
          { label: "Expiry Alerts", value: kpis.expiry, href: "/admin/inventory/expiry-alerts" },
          { label: "Inventory Value", value: formattedValue(kpis.inventoryValue), href: "/admin/inventory/warehouse-inventory" },
          { label: "Total Assets", value: kpis.totalAssets, href: "/admin/asset-list" },
        ]
      : [
          { label: "Total Assets", value: kpis.totalAssets, href: "/admin/asset-list" },
          { label: "Inventory Value", value: formattedValue(kpis.inventoryValue), href: "/admin/inventory/warehouse-inventory" },
          { label: "Low Stock Alerts", value: kpis.lowStock, href: "/admin/inventory/low-stock-alerts" },
          { label: "Expiry Alerts", value: kpis.expiry, href: "/admin/inventory/expiry-alerts" },
          { label: "Active AMCs", value: kpis.amc.active || 0, href: "/admin/maintenance/amc-list" },
        ];

  const adminRowOne = [
    { label: "Total Assets", value: kpis.totalAssets, href: "/admin/asset-list" },
    { label: "Asset Value", value: formattedValue(kpis.assetValue), href: "/admin/asset-list" },
    { label: "Active AMCs", value: `${kpis.amc.active || 0}/${kpis.amc.total || 0}`, href: "/admin/maintenance/amc-list" },
  ];

  const adminRowTwo = [
    { label: "Total Inventory Items", value: inventoryTotals.totalItems, href: "/admin/inventory/warehouse-inventory" },
    { label: "Inventory Value", value: formattedValue(kpis.inventoryValue), href: "/admin/inventory/warehouse-inventory" },
    { label: "Low Stock Items", value: inventoryTotals.lowStock, href: "/admin/inventory/low-stock-alerts" },
    { label: "Overstock Items", value: inventoryTotals.overstock, href: "/admin/inventory/overstock-alerts" },
    { label: "Expiring Soon", value: expiryCount, href: "/admin/inventory/expiry-alerts" },
  ];

  const quickAccess =
    role === "warehouse"
      ? [
          { title: "Inventory Management", description: "Stock tracking, alerts & warehouse operations", icon: Warehouse, tone: "bg-blue-50 text-blue-700", href: "/admin/inventory/stock-dashboard" },
          { title: "Asset Management", description: "View assets, scan items & track movement", icon: Bot, tone: "bg-emerald-50 text-emerald-700", href: "/admin/asset-list" },
        ]
      : [
          { title: "Inventory", description: "Manage stock & warehouse", icon: Warehouse, tone: "bg-blue-50 text-blue-700", href: "/admin/inventory/stock-dashboard" },
          { title: "AI Analytics", description: "Predictions & insights", icon: LineChart, tone: "bg-emerald-50 text-emerald-700", href: "/admin/ai-analytics/insights" },
          { title: "Maintenance", description: "AMC & service tracking", icon: Wrench, tone: "bg-amber-50 text-amber-700", href: "/admin/maintenance/amc-list" },
          { title: "Audit & Reports", description: "Generate & view reports", icon: FileText, tone: "bg-indigo-50 text-indigo-700", href: "/admin/audit-reports/audit-log" },
          { title: "AI Assistant", description: "Chatbot & voice support", icon: Bot, tone: "bg-pink-50 text-pink-700", href: "/admin/ai-assistant/chatbot" },
          { title: "User Management", description: "Manage users & roles", icon: SettingsIcon, tone: "bg-slate-50 text-slate-700", href: "/admin/settings/user-management" },
        ];

  const lineData = useMemo(
    () => ({
      labels: details.trend.length ? details.trend.map((t) => t.label) : ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
      datasets: [
        {
          label: "Assets Added",
          data: details.trend.length ? details.trend.map((t) => t.value) : [0, 0, 0, 0, 0, 0],
          borderColor: "#2563eb",
          backgroundColor: "#2563eb",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    }),
    [details.trend]
  );

  const inventoryLineData = useMemo(
    () => ({
      labels: inventoryTrend.length ? inventoryTrend.map((s) => s.month) : ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
      datasets: [
        {
          label: inventoryStatusLabels.in_stock,
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.inStock) : [0, 0, 0, 0, 0, 0],
          borderColor: inventoryStatusColors.in_stock,
          backgroundColor: inventoryStatusColors.in_stock,
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: inventoryStatusLabels.low,
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.lowStock) : [0, 0, 0, 0, 0, 0],
          borderColor: inventoryStatusColors.low,
          backgroundColor: inventoryStatusColors.low,
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: inventoryStatusLabels.overstock,
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.overstock) : [0, 0, 0, 0, 0, 0],
          borderColor: inventoryStatusColors.overstock,
          backgroundColor: inventoryStatusColors.overstock,
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: inventoryStatusLabels.critical,
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.critical ?? 0) : [0, 0, 0, 0, 0, 0],
          borderColor: inventoryStatusColors.critical,
          backgroundColor: inventoryStatusColors.critical,
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    }),
    [inventoryTrend]
  );

  const inventoryBarData = useMemo(
    () => ({
      labels: inventoryCategoryCounts.length ? inventoryCategoryCounts.map((c) => c.label) : ["No Data"],
      datasets: [
        {
          label: "Count",
          data: inventoryCategoryCounts.length ? inventoryCategoryCounts.map((c) => c.value) : [0],
          backgroundColor: "#2563eb",
        },
      ],
    }),
    [inventoryCategoryCounts]
  );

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

  const multiSeriesPie = useMemo(() => {
    const typeOrder = ["Medical", "Medicine", "IT Asset", "assesories", "Medical Electronics"];
    const typeTotals: Record<string, number> = Object.fromEntries(typeOrder.map((type) => [type, 0]));
    const typeCategoryTotals: Record<string, Record<string, number>> = {};
    const categoryTotals: Record<string, number> = {};
    const categoryItems: Record<string, Record<string, number>> = {};
    const categoryOrder: string[] = [];
    const statusTotals: Record<string, number> = {};
    const statusItems: Record<string, Record<string, number>> = {};
    const statusOrder: string[] = [];

    const normalizeQuantity = (value: unknown) => {
      const qty = Number(value);
      return Number.isFinite(qty) && qty > 0 ? qty : 1;
    };

    const normalizeType = (value: unknown) => {
      const raw = String(value || "").trim();
      const key = raw.toLowerCase();
      if (key === "medical") return "Medical";
      if (key === "medicine") return "Medicine";
      if (key === "it assets" || key === "it asset") return "IT Asset";
      if (key === "accessories" || key === "assesories") return "assesories";
      if (key === "medical electronics" || key === "medical electronic") return "Medical Electronics";
      return raw;
    };

    const normalizeCategory = (value: unknown) => {
      const raw = String(value || "").trim();
      return raw || "Uncategorized";
    };

    const normalizeStatus = (value: unknown) => {
      const raw = String(value || "").trim().toLowerCase();
      return raw || "active";
    };

    const normalizeName = (value: unknown, fallback: string) => {
      const raw = String(value || "").trim();
      return raw || fallback;
    };

    typeCategoryAssets.forEach((asset) => {
      const type = normalizeType(asset.type);
      const category = normalizeCategory(asset.category);
      const status = normalizeStatus(asset.status);
      const name = normalizeName(asset.name, "Unnamed Asset");
      const qty = normalizeQuantity(asset.quantity);

      if (!categoryTotals[category]) {
        categoryTotals[category] = 0;
        categoryItems[category] = {};
        categoryOrder.push(category);
      }
      categoryTotals[category] += qty;
      categoryItems[category][name] = (categoryItems[category][name] || 0) + qty;

      if (!statusTotals[status]) {
        statusTotals[status] = 0;
        statusItems[status] = {};
        statusOrder.push(status);
      }
      statusTotals[status] += qty;
      statusItems[status][name] = (statusItems[status][name] || 0) + qty;

      if (typeOrder.includes(type)) {
        typeTotals[type] += qty;
        if (!typeCategoryTotals[type]) typeCategoryTotals[type] = {};
        typeCategoryTotals[type][category] = (typeCategoryTotals[type][category] || 0) + qty;
      }
    });

    const categoryLabels = [...categoryOrder].sort((a, b) => a.localeCompare(b));
    const statusLabels = [...statusOrder].sort((a, b) => a.localeCompare(b));
    const baseColors = ["#2563eb", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#0ea5e9", "#facc15"];
    const innerColors = typeOrder.map((_, idx) => baseColors[idx % baseColors.length]);
    const middleColors = categoryLabels.map((_, idx) => withAlpha(baseColors[idx % baseColors.length], 0.45 + (idx % 3) * 0.12));
    const outerColors = statusLabels.map((_, idx) => withAlpha(baseColors[idx % baseColors.length], 0.7));

    return {
      typeLabels: typeOrder,
      categoryLabels,
      statusLabels,
      typeCategoryTotals,
      categoryItems,
      statusItems,
      data: {
        labels: categoryLabels,
        datasets: [
          {
            label: "Status",
            data: statusLabels.map((status) => statusTotals[status] || 0),
            backgroundColor: outerColors,
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
            weight: 1,
          },
          {
            label: "Categories",
            data: categoryLabels.map((category) => categoryTotals[category] || 0),
            backgroundColor: middleColors,
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
            weight: 1,
          },
          {
            label: "Types",
            data: typeOrder.map((type) => typeTotals[type] || 0),
            backgroundColor: innerColors,
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
            weight: 1,
          },
        ],
      },
    };
  }, [typeCategoryAssets, withAlpha]);

  const multiSeriesPieOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: "0%",
      plugins: {
        legend: { display: false },
        tooltip: {
          mode: "nearest" as const,
          intersect: true,
          callbacks: {
            title: (items: any) => {
              if (!items?.length) return "";
              const item = items[0];
              if (item.datasetIndex === 0) {
                return multiSeriesPie.statusLabels[item.dataIndex] || "";
              }
              if (item.datasetIndex === 1) {
                return multiSeriesPie.categoryLabels[item.dataIndex] || "";
              }
              if (item.datasetIndex === 2) {
                return multiSeriesPie.typeLabels[item.dataIndex] || "";
              }
              return "";
            },
            label: (ctx: any) => {
              if (ctx.datasetIndex === 0) {
                const statusLabel = multiSeriesPie.statusLabels[ctx.dataIndex];
                const items = Object.entries(multiSeriesPie.statusItems[statusLabel] || {}).sort((a, b) => b[1] - a[1]);
                if (!items.length) return ["No items"];
                const lines = items.map(([name, qty]) => `${truncateLabel(name, 32)}: ${qty}`);
                if (lines.length > MAX_TOOLTIP_ITEMS) {
                  const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                  trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                  return trimmed;
                }
                return lines;
              }
              if (ctx.datasetIndex === 1) {
                const categoryLabel = multiSeriesPie.categoryLabels[ctx.dataIndex];
                const items = Object.entries(multiSeriesPie.categoryItems[categoryLabel] || {}).sort((a, b) => b[1] - a[1]);
                if (!items.length) return ["No items"];
                const lines = items.map(([name, qty]) => `${truncateLabel(name, 32)}: ${qty}`);
                if (lines.length > MAX_TOOLTIP_ITEMS) {
                  const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                  trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                  return trimmed;
                }
                return lines;
              }
              if (ctx.datasetIndex === 2) {
                const typeLabel = multiSeriesPie.typeLabels[ctx.dataIndex];
                const categoryTotals = multiSeriesPie.typeCategoryTotals[typeLabel] || {};
                const entries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
                if (!entries.length) return ["No categories"];
                const lines = entries.map(([category, qty]) => `${truncateLabel(category, 26)}: ${qty}`);
                if (lines.length > MAX_TOOLTIP_ITEMS) {
                  const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                  trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                  return trimmed;
                }
                return lines;
              }
              return "";
            },
          },
        },
      },
    }),
    [multiSeriesPie, truncateLabel]
  );

  const warehouseTasks: { label: string; time: string; status: "high" | "medium" | "low"; done: boolean; icon: ReactNode }[] = [];
  const warehouseExpiring: { label: string; days: number; qty: number; date: string }[] = [];
  const auditorReports: { id: string; area: string; compliance: string; status: string; date: string }[] = [];
  const auditorAlerts: { title: string; detail: string; priority: string; status: string }[] = [];
  const auditorDiscrepancyFlags: { title: string; detail: string; time: string }[] = [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={role === "warehouse" ? "Warehouse Dashboard" : role === "auditor" ? "Auditor Dashboard" : "Admin Dashboard"}
        subtitle={
          role === "warehouse"
            ? "Inventory operations and daily workload overview"
            : role === "auditor"
              ? "Audit reports, compliance monitoring, and irregularity tracking"
              : "Welcome back! Here's your asset management overview"
        }
        actions={
          role === "auditor" ? (
            <div className="flex gap-2">
              <a
                href="/admin/audit-reports/generate-report"
                className="rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
              >
                Generate Report
              </a>
              <a
                href="/admin/audit-reports/audit-log"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Audit Log
              </a>
            </div>
          ) : undefined
        }
      />

      {role === "admin" ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {adminRowOne.map((kpi) => (
              <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} />
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-5">
            {adminRowTwo.map((kpi) => (
              <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} />
            ))}
          </div>
        </div>
      ) : (
        <div className={`grid gap-4 ${role === "warehouse" ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-5"}`}>
          {kpiCards.map((kpi) => (
            <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} />
          ))}
        </div>
      )}

      {/* QUICK ACCESS TEMP DISABLED — uncomment to re-enable */}
      {/* <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Quick Access</h3>
        <div className={`mt-3 grid gap-3 ${role === "warehouse" || role === "auditor" ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
          {quickAccess.map((item) => {
            const Icon = item.icon;
            const href = item.href || "/admin/dashboard";

            return (
              <Link
                key={item.title}
                href={href}
                className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 hover:border-slate-200"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </Card> */}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-lg font-semibold text-slate-900">Asset Trend</h3>
          <div className="mt-3 h-[420px]">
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
        <Card className="p-5">
          <h3 className="text-lg font-semibold text-slate-900">Asset Type → Category → Status</h3>
          <p className="text-sm text-slate-500">Inner ring: types, middle: categories, outer: status.</p>
          <div className="mt-3 h-[420px]">
            {typeCategoryLoading ? (
              <p className="text-sm text-slate-500">Loading...</p>
            ) : typeCategoryError ? (
              <p className="text-sm text-rose-600">{typeCategoryError}</p>
            ) : typeCategoryAssets.length ? (
              <Pie data={multiSeriesPie.data} options={multiSeriesPieOptions} />
            ) : (
              <p className="text-sm text-slate-500">No data available.</p>
            )}
          </div>
        </Card>
      </div>
      {role === "admin" && <StockDashboardCharts stockStatusTrend={inventoryTrend} inventoryItems={inventoryItems} />}
      {role === "warehouse" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Weekly Stock Activity</h3>
            <div className="h-80">
              <Line
                data={inventoryLineData}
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
            <h3 className="text-lg font-semibold text-slate-900">Inventory Status by Category</h3>
            <div className="h-80">
              <Bar
                data={inventoryBarData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: "bottom" } },
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          </Card>
        </div>
      )}
      {role === "warehouse" && <div />}
      {role === "auditor" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Audit Reports</h3>
            <div className="mt-3 space-y-3">
              {auditorReports.map((report) => (
                <div key={report.id} className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-inner">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{report.id}</p>
                      <p className="text-xs text-slate-600">{report.area}</p>
                      <p className="text-xs text-slate-600">Compliance: {report.compliance}</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${
                          report.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : report.status === "in-progress"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {report.status}
                      </p>
                      <p className="text-xs text-slate-500">{report.date}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Irregularities</h3>
            <div className="mt-3 space-y-3">
              {auditorAlerts.map((alert) => (
                <div key={alert.title} className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-rose-700">{alert.title}</p>
                    <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">{alert.priority}</span>
                  </div>
                  <p className="text-sm text-rose-900">{alert.detail}</p>
                  <p className="text-xs font-semibold text-amber-700">{alert.status}</p>
                </div>
              ))}
              <a href="/admin/ai-analytics/fraud-detection" className="mt-2 inline-flex items-center justify-center rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">
                View All Alerts
              </a>
            </div>
          </Card>
        </div>
      )}
      {role === "auditor" && (
        <div className="grid gap-4 lg:grid-cols-1">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Asset Discrepancy Flags</h3>
            <div className="mt-3 divide-y divide-slate-100">
              {auditorDiscrepancyFlags.map((flag) => (
                <div key={flag.title} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{flag.title}</p>
                    <p className="text-xs text-slate-600">{flag.detail}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">{flag.time}</p>
                    <a href="/admin/ai-analytics/fraud-detection" className="text-sm font-semibold text-orange-600 hover:underline">
                      Investigate →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
