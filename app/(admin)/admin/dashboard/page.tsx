"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import KpiStat from "@/app/components/KpiStat";
import PageHeader from "@/app/components/PageHeader";
import { Warehouse, LineChart, Wrench, FileText, Bot, Settings as SettingsIcon, Clock3 } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, BarElement, RadialLinearScale } from "chart.js";
import { Bar, Line, Pie, Radar, Doughnut } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, RadialLinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);

export default function AdminDashboardPage() {
  const apiBase = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
  const [role, setRole] = useState<"admin" | "warehouse" | "auditor">("admin");
  const [kpis, setKpis] = useState({
    totalAssets: 0,
    inventoryValue: 0,
    lowStock: 0,
    expiry: 0,
    amc: { total: 0, active: 0, expiring: 0, expired: 0 },
  });
  const [details, setDetails] = useState<{ categoryDistribution: { label: string; value: number }[]; trend: { label: string; value: number }[] }>({
    categoryDistribution: [],
    trend: [],
  });
  const [inventoryTrend, setInventoryTrend] = useState<
    { month: string; inStock: number; lowStock: number; overstock: number }[]
  >([]);
  const [inventoryCategoryCounts, setInventoryCategoryCounts] = useState<{ label: string; value: number }[]>([]);
  const [radarData, setRadarData] = useState<{
    types: string[];
    categories: string[];
    typeTotals: Record<string, number>;
    typeCategoryCounts: Record<string, Record<string, number>>;
    typeCategoryItems: Record<string, Record<string, { name: string; quantity: number }[]>>;
    categoryItems: Record<string, { name: string; quantity: number; type: string }[]>;
  } | null>(null);
  const [sunburstData, setSunburstData] = useState<{
    types: { type: string; qty: number; categories: { category: string; qty: number; items: { name: string; qty: number }[] }[] }[];
  } | null>(null);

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
        const radarRes = await fetch(`${apiBase}/kpis/type-category-radar`, { headers });
        if (radarRes.ok) {
          const radarJson = await radarRes.json();
          setRadarData(radarJson);
        }
        const sunburstRes = await fetch(`${apiBase}/admin/assets/sunburst`, { headers });
        if (sunburstRes.ok) {
          const sunburstJson = await sunburstRes.json();
          setSunburstData(sunburstJson);
        }
        const inventoryRes = await fetch(`${apiBase}/inventory/stock-dashboard`, { headers });
        if (inventoryRes.ok) {
          const inventoryData = await inventoryRes.json();
          setInventoryTrend(inventoryData?.stockStatusTrend || []);
          setInventoryCategoryCounts(inventoryData?.categoryCounts || []);
        }
      } catch (err) {
        console.error(err);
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

  const pieData = useMemo(
    () => ({
      labels: details.categoryDistribution.length ? details.categoryDistribution.map((c) => c.label) : ["No Data"],
      datasets: [
        {
          data: details.categoryDistribution.length ? details.categoryDistribution.map((c) => c.value) : [1],
          backgroundColor: ["#2563eb", "#10b981", "#f59e0b", "#a855f7", "#ef4444", "#14b8a6"],
        },
      ],
    }),
    [details.categoryDistribution]
  );

  const barData = useMemo(
    () => ({
      labels: details.categoryDistribution.length ? details.categoryDistribution.map((c) => c.label) : ["No Data"],
      datasets: [
        {
          label: "Count",
          data: details.categoryDistribution.length ? details.categoryDistribution.map((c) => c.value) : [0],
          backgroundColor: "#2563eb",
        },
      ],
    }),
    [details.categoryDistribution]
  );

  const inventoryLineData = useMemo(
    () => ({
      labels: inventoryTrend.length ? inventoryTrend.map((s) => s.month) : ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
      datasets: [
        {
          label: "In Stock",
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.inStock) : [0, 0, 0, 0, 0, 0],
          borderColor: "#2563eb",
          backgroundColor: "#2563eb",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Low Stock",
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.lowStock) : [0, 0, 0, 0, 0, 0],
          borderColor: "#f97316",
          backgroundColor: "#f97316",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Overstock",
          data: inventoryTrend.length ? inventoryTrend.map((s) => s.overstock) : [0, 0, 0, 0, 0, 0],
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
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

  const radarChartData = useMemo(() => {
    const labels = radarData?.types || [];
    const typeTotals = radarData?.typeTotals || {};
    const categories = radarData?.categories || [];
    const countsByType = radarData?.typeCategoryCounts || {};
    const palette = ["#0ea5e9", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#6366f1", "#facc15", "#e11d48"];

    const datasets: any[] = [];
    if (labels.length) {
      datasets.push({
        label: "Type Totals",
        data: labels.map((type) => typeTotals[type] || 0),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.12)",
        pointRadius: 3,
        pointHoverRadius: 4,
        pointHitRadius: 8,
        borderWidth: 2,
        _metaKind: "type",
      });
    }

    categories.forEach((category, idx) => {
      const color = palette[idx % palette.length];
      datasets.push({
        label: category,
        data: labels.map((type) => countsByType[type]?.[category] || 0),
        borderColor: color,
        backgroundColor: "transparent",
        pointRadius: 0,
        pointHoverRadius: 3,
        pointHitRadius: 8,
        borderWidth: 1,
        fill: false,
        _metaKind: "category",
        _metaCategory: category,
      });
    });

    return { labels, datasets };
  }, [radarData]);

  const radarOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: true },
      plugins: {
        legend: { display: false },
        tooltip: {
          mode: "nearest",
          intersect: true,
          callbacks: {
            title: (items: any) => {
              if (!items?.length) return "";
              const item = items[0];
              const dataset = item.dataset as any;
              const typeLabel = String(item.label || "");
              if (dataset?._metaKind === "type") {
                return `Type: ${typeLabel}`;
              }
              if (dataset?._metaKind === "category") {
                const category = dataset?._metaCategory || dataset?.label || "";
                return `Category: ${category}`;
              }
              return typeLabel;
            },
            label: (ctx: any) => {
              if (!radarData) return "";
              const dataset = ctx.dataset as any;
              const typeLabel = String(ctx.label || "");
              if (dataset?._metaKind === "type") {
                const total = radarData.typeTotals?.[typeLabel] ?? ctx.raw ?? 0;
                const categoryCounts = radarData.typeCategoryCounts?.[typeLabel] || {};
                const entries = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);
                const lines = [`Total Assets: ${total}`];
                const breakdown = entries.map(([category, count]) => `${truncateLabel(String(category), 24)}: ${count}`);
                if (breakdown.length > MAX_TOOLTIP_ITEMS) {
                  const trimmed = breakdown.slice(0, MAX_TOOLTIP_ITEMS);
                  trimmed.push(`+${breakdown.length - MAX_TOOLTIP_ITEMS} more`);
                  return lines.concat(trimmed);
                }
                return lines.concat(breakdown);
              }
              if (dataset?._metaKind === "category") {
                const category = dataset?._metaCategory || dataset?.label || "";
                const items = radarData.categoryItems?.[category] || [];
                if (!items.length) return ["No assets"];
                const lines = items
                  .slice(0, MAX_TOOLTIP_ITEMS)
                  .map((item) => `${truncateLabel(String(item.name), 32)}: ${item.quantity}`);
                if (items.length > MAX_TOOLTIP_ITEMS) {
                  lines.push(`+${items.length - MAX_TOOLTIP_ITEMS} more`);
                }
                return lines;
              }
              return ctx.formattedValue ? `Total Assets: ${ctx.formattedValue}` : "";
            },
          },
        },
      },
      scales: {
        r: {
          beginAtZero: true,
          ticks: { precision: 0 },
          pointLabels: {
            font: { size: 11 },
            callback: (label: string) => truncateLabel(String(label), 16),
          },
        },
      },
    }),
    [radarData]
  );

  const sunburst = useMemo(() => {
    const types = sunburstData?.types || [];
    const typeLabels = types.map((t) => t.type);
    const typeTotals = types.map((t) => t.qty);
    const baseColors = ["#2563eb", "#22c55e", "#f97316", "#a855f7", "#ef4444", "#14b8a6", "#0ea5e9", "#facc15"];
    const innerColors = typeLabels.map((_, idx) => baseColors[idx % baseColors.length]);

    const outerSegments: { type: string; category: string; qty: number; items: { name: string; qty: number }[]; typeIndex: number }[] = [];
    types.forEach((type, typeIndex) => {
      (type.categories || []).forEach((category) => {
        outerSegments.push({
          type: type.type,
          category: category.category,
          qty: category.qty,
          items: category.items || [],
          typeIndex,
        });
      });
    });

    const outerData = outerSegments.map((segment) => segment.qty);
    const outerColors = outerSegments.map((segment, idx) => {
      const base = baseColors[segment.typeIndex % baseColors.length];
      const alpha = 0.35 + (idx % 3) * 0.18;
      return withAlpha(base, alpha);
    });

    return {
      types,
      outerSegments,
      data: {
        labels: typeLabels,
        datasets: [
          {
            label: "Types",
            data: typeTotals,
            backgroundColor: innerColors,
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
          },
          {
            label: "Categories",
            data: outerData,
            backgroundColor: outerColors,
            borderColor: "#ffffff",
            borderWidth: 1,
            hoverOffset: 2,
          },
        ],
      },
    };
  }, [sunburstData, withAlpha]);

  const sunburstOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: "45%",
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
                return `Type: ${item.label || ""}`;
              }
              if (item.datasetIndex === 1) {
                const segment = sunburst.outerSegments[item.dataIndex];
                return segment ? `Category: ${segment.category}` : "";
              }
              return "";
            },
            label: (ctx: any) => {
              if (ctx.datasetIndex === 0) {
                const typeName = String(ctx.label || "");
                const typeEntry = sunburst.types.find((t) => t.type === typeName);
                if (!typeEntry) return ["No categories"];
                const categories = [...(typeEntry.categories || [])].sort((a, b) => b.qty - a.qty);
                const lines = categories.map((cat) => `${truncateLabel(cat.category, 26)}: ${cat.qty}`);
                if (lines.length > MAX_TOOLTIP_ITEMS) {
                  const trimmed = lines.slice(0, MAX_TOOLTIP_ITEMS);
                  trimmed.push(`+${lines.length - MAX_TOOLTIP_ITEMS} more`);
                  return trimmed;
                }
                return lines;
              }
              if (ctx.datasetIndex === 1) {
                const segment = sunburst.outerSegments[ctx.dataIndex];
                if (!segment || !segment.items?.length) return ["No items"];
                const items = [...segment.items].sort((a, b) => b.qty - a.qty);
                const lines = items.map((item) => `${truncateLabel(item.name, 32)}: ${item.qty}`);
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
    [sunburst, truncateLabel]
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

      <div className={`grid gap-4 ${role === "warehouse" ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-5"}`}>
        {kpiCards.map((kpi) => (
          <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} />
        ))}
      </div>

      <Card className="p-4">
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
      </Card>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-4 lg:col-span-3">
          <h3 className="text-lg font-semibold text-slate-900">Asset Trend</h3>
          <div className="mt-3 h-[260px]">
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
        <Card className="p-4 lg:col-span-9">
          <h3 className="text-lg font-semibold text-slate-900">Asset Distribution by Category</h3>
          <div className="mt-3 h-[260px] flex items-center justify-center">
            <Pie
              data={pieData}
              options={{
                plugins: {
                  legend: {
                    position: "right",
                    labels: { boxWidth: 10, font: { size: 11 }, padding: 12 },
                  },
                },
                responsive: true,
                maintainAspectRatio: false,
              }}
            />
          </div>
        </Card>
      </div>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Asset Type & Category Distribution</h3>
        <p className="text-sm text-slate-500">Hover on a type to see category counts, or a category to see asset quantities.</p>
        <div className="mt-3 h-[360px]">
          {radarChartData.labels.length ? (
            <Radar data={radarChartData} options={radarOptions} />
          ) : (
            <p className="text-sm text-slate-500">No data available.</p>
          )}
        </div>
      </Card>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Asset Type → Category Distribution</h3>
        <p className="text-sm text-slate-500">Inner ring shows type totals; outer ring shows category quantities.</p>
        <div className="mt-3 h-[360px]">
          {sunburst.types.length ? (
            <Doughnut data={sunburst.data} options={sunburstOptions} />
          ) : (
            <p className="text-sm text-slate-500">No data available.</p>
          )}
        </div>
      </Card>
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
