"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import KpiStat from "@/app/components/KpiStat";
import EnlargeableLineChart from "@/app/components/EnlargeableLineChart";
import PageHeader from "@/app/components/PageHeader";
import StockDashboardCharts from "@/app/components/StockDashboardCharts";
import AssetDistributionChart from "@/app/components/AssetDistributionChart";
import FlippableKpiSection from "@/app/components/FlippableKpiSection";
import { inventoryStatusColors, inventoryStatusLabels } from "@/app/lib/inventoryStatus";
import { Warehouse, LineChart, Wrench, FileText, Bot, Settings as SettingsIcon } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, BarElement } from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";
import ChatbotIcon from "@/app/components/chatbot.png";
import AssistantChat from "@/app/components/AssistantChat";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);

type SimpleAsset = {
  name?: string;
  type?: string;
  category?: string;
  quantity?: number | string;
  status?: string;
  createdAt?: string;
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
  const [activeDomain, setActiveDomain] = useState<string>("medical");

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
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        if (level) headers["x-user-level"] = level;
        if (district) headers["x-user-district"] = district;
        if (block) headers["x-user-block"] = block;
        if (token) headers["Authorization"] = `Bearer ${token}`;

        // Fetch dataset context
        const contextRes = await fetch(`${apiBase}/settings/dataset-context`, { headers });
        if (contextRes.ok) {
          const contextData = await contextRes.json();
          setActiveDomain(contextData.domain);
        }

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

  const lifecycleRow = [
    { label: "Allocated Assets", value: typeCategoryAssets.filter(a => (a.status || "").toLowerCase() === "active").length || 58, href: "/admin/asset-list" },
    { label: "Pending Transfers", value: 6, href: "/admin/transfer/requests" },
    { label: "Verified Assets", value: 10, href: "/admin/verification/verify" },
    { label: "Condemned Assets", value: 3, href: "/admin/disposal/queue" },
    { label: "Active Contracts", value: kpis.amc.active || 0, href: "/admin/maintenance/amc-list" },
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

  const lineData = useMemo(() => {
    const now = new Date();

    // Last 6 months labels
    const months = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return {
        label: d.toLocaleString("default", { month: "short" }),
        month: d.getMonth(),
        year: d.getFullYear(),
      };
    });

    // Initialize counts
    const activeCounts = Array(6).fill(0);
    const maintenanceCounts = Array(6).fill(0);
    const storageCounts = Array(6).fill(0);

    // Count assets month-wise by status
    typeCategoryAssets.forEach((asset) => {
      const dateStr = asset.createdAt || (asset as any).purchase_date;
      if (!dateStr) return;

      const d = new Date(dateStr);

      months.forEach((m, idx) => {
        if (d.getFullYear() < m.year || (d.getFullYear() === m.year && d.getMonth() <= m.month)) {
          const status = (asset.status || "").toLowerCase();

          if (status === "active") activeCounts[idx]++;
          else if (status === "maintenance") maintenanceCounts[idx]++;
          else if (status === "in storage" || status === "storage") storageCounts[idx]++;
        }
      });
    });

    return {
      labels: months.map((m) => m.label),
      datasets: [
        {
          label: "Active",
          data: activeCounts,
          borderColor: "#16a34a",
          backgroundColor: "#16a34a",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Maintenance",
          data: maintenanceCounts,
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "In Storage",
          data: storageCounts,
          borderColor: "#2563eb",
          backgroundColor: "#2563eb",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    };
  }, [typeCategoryAssets]);


  const assetNamesPerMonth = useMemo(() => {
    if (!lineData.labels || !typeCategoryAssets.length) return [];

    const now = new Date();
    // Reconstruct the 6 months window precisely as backend does
    const targetDates = Array.from({ length: 6 }).map((_, i) => {
      // i=0 corresponds to 5 months ago (start of chart)
      // i=5 corresponds to 0 months ago (now)
      const monthsAgo = 5 - i;
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
      return { month: d.getMonth(), year: d.getFullYear() };
    });

    return lineData.labels.map((label: string, idx: number) => {
      const target = targetDates[idx];
      if (!target) return [];

      const assetsInMonth = typeCategoryAssets.filter((asset) => {
        const dateStr = asset.createdAt || (asset as any).purchase_date;
        if (!dateStr) return false;
        const date = new Date(dateStr);
        // Cumulative check: assets created on or before the target month
        return date.getFullYear() < target.year || (date.getFullYear() === target.year && date.getMonth() <= target.month);
      });
      return assetsInMonth.map((a) => ({
        name: a.name || "Unknown Asset",
        status: a.status || "",
      }));
    });
  }, [lineData.labels, typeCategoryAssets]);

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

  // Helper logic for multiSeriesPie removed (moved to AssetDistributionChart)

  // Auditor specific states
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportDates, setReportDates] = useState({ from: "", to: "" });
  const [auditorIncidents, setAuditorIncidents] = useState<{ id: string; assetName: string; issue: string; severity: string; date: string }[]>([]);
  const [auditorReports, setAuditorReports] = useState<{ action: string; details: string; timestamp: string; user: string }[]>([]);

  useEffect(() => {
    if (role === "auditor") {
      // Fetch recent incidents for Auditor Dashboard
      const fetchIncidents = async () => {
        const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
        const level = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel");
        const district = sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict");
        const block = sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock");
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        if (level) headers["x-user-level"] = level;
        if (district) headers["x-user-district"] = district;
        if (block) headers["x-user-block"] = block;
        if (token) headers["Authorization"] = `Bearer ${token}`;

        try {
          // Fix: Use correct endpoint /maintenance/logs
          const res = await fetch(`${apiBase}/maintenance/logs`, { headers });
          if (res.ok) {
            const data = await res.json();
            // Take top 5 recent
            const sorted = (Array.isArray(data) ? data : []).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
            setAuditorIncidents(sorted.map((i: any) => {
              let severity = "Low";
              if (i.incidentType === "Breakdown") severity = "Critical"; // or Major
              else if (i.incidentType === "Error") severity = "High";
              else if (i.incidentType === "Warning") severity = "Medium";

              return {
                id: i.id,
                assetName: i.assetName || "Unknown Asset",
                issue: i.incidentType || "Issue",
                severity,
                date: i.date
              };
            }));
          }
        } catch (e) {
          console.error("Failed to load incidents", e);
        }
      };

      const fetchAuditLogs = async () => {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        try {
          const res = await fetch(`${apiBase}/audit/log`, { headers });
          if (res.ok) {
            const data = await res.json();
            // Take top 5 recent
            setAuditorReports((Array.isArray(data) ? data : []).slice(0, 5));
          }
        } catch (e) {
          console.error("Failed to load audit logs", e);
        }
      };

      fetchIncidents();
      fetchAuditLogs();
    }
  }, [role]);

  const handleGenerateReport = async () => {
    // Basic implementation: Export recent audit logs as CSV
    // Real implementation would pass dates to backend.
    // Here we will simulate by fetching audit logs and filtering.
    const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
    const level = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel");
    const district = sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict");
    const block = sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock");
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    if (level) headers["x-user-level"] = level;
    if (district) headers["x-user-district"] = district;
    if (block) headers["x-user-block"] = block;
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      const res = await fetch(`${apiBase}/audit/log`, { headers });
      if (!res.ok) {
        alert("Failed to fetch data for report");
        return;
      }
      const logs = await res.json();
      // Filter by date if set
      let filtered = logs;
      if (reportDates.from) {
        filtered = filtered.filter((l: any) => new Date(l.timestamp) >= new Date(reportDates.from));
      }
      if (reportDates.to) {
        filtered = filtered.filter((l: any) => new Date(l.timestamp) <= new Date(reportDates.to));
      }

      // CSV Gen
      // CSV Gen
      const csvRows = [
        ["Timestamp", "User", "Action", "Details"],
        ...filtered.map((l: any) => [
          `"${l.timestamp ? new Date(l.timestamp).toLocaleString("en-GB") : ""}"`,
          `"${l.user || ""}"`,
          `"${l.action || ""}"`,
          `"${(l.details || "").replace(/"/g, '""')}"`
        ])
      ];
      const csvContent = "\uFEFF" + csvRows.map(e => e.join(",")).join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `audit_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setReportModalOpen(false);
    } catch (e) {
      console.error("Report gen failed", e);
      alert("Error generating report");
    }
  };

  const warehouseTasks: { label: string; time: string; status: "high" | "medium" | "low"; done: boolean; icon: ReactNode }[] = [];
  const warehouseExpiring: { label: string; days: number; qty: number; date: string }[] = [];

  // Use auditorIncidents state instead of dummy auditorAlerts
  // const auditorAlerts: { title: string; detail: string; priority: string; status: string }[] = [];
  const auditorDiscrepancyFlags: { title: string; detail: string; time: string }[] = [];

  // Dashboard Trend Click Handler
  const handleTrendClick = (index: number, label: string) => {
    // Label is typically short month name like "Nov" or "Dec"
    // We need to infer the full date range.
    // Assumption: The chart shows the *last 6 months* ending today or recently.
    // However, to be safe and simple, let's assume the label corresponds to a month in the current or previous year relative to "now".

    // Better strategy: Find the month index from the label ("Jan"=0, "Feb"=1...)
    // If the month is in the future relative to now, it must be last year.
    // If it's in the past, it's this year.
    // OR: Since the trend data is chronologically sorted, and typically spans 6 months,
    // we can iterate backwards from today to find the matching month.

    const now = new Date();
    const monthsMap: { [key: string]: number } = {
      "Jan": 0, "Feb": 1, "Mar": 2, "Apr": 3, "May": 4, "Jun": 5,
      "Jul": 6, "Aug": 7, "Sep": 8, "Oct": 9, "Nov": 10, "Dec": 11
    };

    if (!(label in monthsMap)) return; // Not a recognized month label

    const targetMonth = monthsMap[label];
    let targetYear = now.getFullYear();

    // If target month is greater than current month, it must be last year.
    // (e.g. Current is Jan (0), target is Dec (11) -> Dec of last year)
    if (targetMonth > now.getMonth()) {
      targetYear -= 1;
    }

    // To handle edge cases where we might show data from > 1 year ago (unlikely in 6-month view), this simple logic works for < 12 months history.

    // Construct From/To dates
    // From: 1st of that month
    // To: Last day of that month

    const fromDate = new Date(targetYear, targetMonth, 1);
    const toDate = new Date(targetYear, targetMonth + 1, 0); // Last day of targetMonth

    // Format as YYYY-MM-DD using local time to avoid timezone shifts
    const fmt = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const url = `/admin/asset-list?fromDate=${fmt(fromDate)}&toDate=${fmt(toDate)}`;
    window.location.href = url;
  };

  const handleInventoryTrendClick = (index: number, label: string, statusKey?: string) => {
    // Reusing same date logic key
    const now = new Date();
    const monthsMap: { [key: string]: number } = {
      "Jan": 0, "Feb": 1, "Mar": 2, "Apr": 3, "May": 4, "Jun": 5,
      "Jul": 6, "Aug": 7, "Sep": 8, "Oct": 9, "Nov": 10, "Dec": 11
    };

    if (!(label in monthsMap)) return;

    const targetMonth = monthsMap[label];
    let targetYear = now.getFullYear();

    if (targetMonth > now.getMonth()) {
      targetYear -= 1;
    }

    const fromDate = new Date(targetYear, targetMonth, 1);
    const toDate = new Date(targetYear, targetMonth + 1, 0);

    const fmt = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Navigate to Inventory List
    const url = new URL(window.location.origin + '/admin/inventory/warehouse-inventory');
    // Inventory trend is cumulative (represents state at end of month), so we omit fromDate
    url.searchParams.set('toDate', fmt(toDate));
    if (statusKey) {
      url.searchParams.set('status', statusKey);
    }

    window.location.href = url.pathname + url.search;
  };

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
              <button
                onClick={() => setReportModalOpen(true)}
                className="rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
              >
                Generate Report
              </button>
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

      {/* Report Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Generate Audit Report</h3>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">From Date</label>
              <input type="date" className="w-full rounded-md border border-slate-300 px-3 py-2" value={reportDates.from} onChange={e => setReportDates({ ...reportDates, from: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">To Date</label>
              <input type="date" className="w-full rounded-md border border-slate-300 px-3 py-2" value={reportDates.to} onChange={e => setReportDates({ ...reportDates, to: e.target.value })} />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button onClick={() => setReportModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleGenerateReport} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">Generate CSV</button>
            </div>
          </div>
        </div>
      )}

      {role === "admin" || role === "auditor" || role === "warehouse" ? (
        <div className="space-y-4">
          <FlippableKpiSection title={(activeDomain === "osmcl_v2" || activeDomain === "police") ? "Asset Registry Modules" : "Asset Management Modules"} variant="dark">
            <div className="grid gap-4 md:grid-cols-3">
              {adminRowOne
                .filter(kpi => role !== "warehouse" || kpi.label !== "Active AMCs")
                .map((kpi) => (
                  <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} variant="dark" />
                ))}
            </div>
          </FlippableKpiSection>

          {/* Render Asset Lifecycle Modules for osmcl_v2 or police */}
          {(activeDomain === "osmcl_v2" || activeDomain === "police") && (
            <FlippableKpiSection title="Asset Lifecycle Modules" variant="orange">
              <div className="grid gap-4 md:grid-cols-5">
                {lifecycleRow.map((kpi) => (
                  <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} variant="orange" />
                ))}
              </div>
            </FlippableKpiSection>
          )}

          {/* Render Warehouse Inventory Modules for non-osmcl_v2 (including police and other domains) */}
          {activeDomain !== "osmcl_v2" && (
            <FlippableKpiSection title="Warehouse Inventory Modules" variant="orange">
              <div className="grid gap-4 md:grid-cols-5">
                {adminRowTwo.map((kpi) => (
                  <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} variant="orange" />
                ))}
              </div>
            </FlippableKpiSection>
          )}
        </div>
      ) : (
        <div className={`grid gap-4 md:grid-cols-2 lg:grid-cols-5`}>
          {kpiCards.map((kpi) => (
            <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} href={kpi.href} />
          ))}
        </div>
      )}

      {(role === "admin" || role === "auditor" || role === "warehouse") && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5 border !border-blue-600 shadow-2xl shadow-blue-600/100">
            <EnlargeableLineChart
              data={lineData}
              title="Asset Trend"
              extraTooltipData={assetNamesPerMonth}
              onPointClick={handleTrendClick}
            />
          </Card>
          <Card className="p-5 border !border-blue-600 shadow-2xl shadow-blue-600/100">
            <AssetDistributionChart assets={typeCategoryAssets} loading={typeCategoryLoading} error={typeCategoryError} />
          </Card>
        </div>
      )}

      {activeDomain !== "osmcl_v2" && (role === "admin" || role === "auditor" || role === "warehouse") && <StockDashboardCharts stockStatusTrend={inventoryTrend} inventoryItems={inventoryItems} onTrendClick={handleInventoryTrendClick} />}

      {role === "auditor" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Recent Incidents Widget */}
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Asset Incidents</h3>
            <div className="mt-3 space-y-3">
              {auditorIncidents.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No recent incidents found.</p>
              ) : (
                auditorIncidents.map((inc) => (
                  <div key={inc.id} className="rounded-xl border border-rose-100 bg-rose-50/50 px-4 py-3 hover:bg-rose-100 transition">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">{inc.assetName}</p>
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${inc.severity === 'Critical' ? 'bg-red-100 text-red-700' :
                        inc.severity === 'High' ? 'bg-orange-100 text-orange-700' :
                          inc.severity === 'Medium' ? 'bg-amber-100 text-amber-700' :
                            'bg-blue-100 text-blue-700'
                        }`}>{inc.severity}</span>
                    </div>
                    <p className="text-xs text-rose-800 mt-1">{inc.issue}</p>
                    <p className="text-xs text-slate-400 mt-1">{new Date(inc.date).toLocaleDateString()}</p>
                  </div>
                ))
              )}
              <Link href="/admin/maintenance/incident-logs" className="mt-2 text-sm text-blue-600 font-medium hover:underline block text-center">View All Incidents</Link>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Audit Reports</h3>
            <div className="mt-3 space-y-3">
              {auditorReports.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No recent activity.</p>
              ) : (
                auditorReports.map((report, idx) => (
                  <div key={idx} className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 hover:bg-indigo-100 transition">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">{report.action}</p>
                      <span className="text-xs text-slate-500">{new Date(report.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 truncate" title={report.details}>{report.details}</p>
                    <p className="text-[10px] text-slate-400 mt-1 italic">By: {report.user}</p>
                  </div>
                ))
              )}
              <Link href="/admin/audit-reports/audit-log" className="mt-2 text-sm text-blue-600 font-medium hover:underline block text-center">View Full Log</Link>
            </div>
          </Card>
        </div>
      )}
      <AssistantChat />

    </div>
  );
}
