"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import KpiStat from "@/app/components/KpiStat";
import PageHeader from "@/app/components/PageHeader";
import { Warehouse, LineChart, Wrench, FileText, Bot, Settings as SettingsIcon, Clock3 } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, BarElement } from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);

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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = sessionStorage.getItem("userRole");
    if (stored === "warehouse" || stored === "auditor") setRole(stored);
    else setRole("admin");
    const load = async () => {
      try {
        const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
        if (sessionStorage.getItem("userLevel")) headers["x-user-level"] = sessionStorage.getItem("userLevel") as string;
        if (sessionStorage.getItem("userDistrict")) headers["x-user-district"] = sessionStorage.getItem("userDistrict") as string;
        if (sessionStorage.getItem("userBlock")) headers["x-user-block"] = sessionStorage.getItem("userBlock") as string;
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
        <Card className="p-4 lg:col-span-4">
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
        <Card className="p-4 lg:col-span-8">
          <h3 className="text-lg font-semibold text-slate-900">Asset Distribution by Category</h3>
          <div className="mt-3 h-[260px] flex items-center justify-center">
            <Pie
              data={pieData}
              options={{
                plugins: {
                  legend: {
                    position: "right",
                    labels: { boxWidth: 10, font: { size: 11 } },
                  },
                },
                responsive: true,
                maintainAspectRatio: false,
              }}
            />
          </div>
        </Card>
      </div>
      {role === "warehouse" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Weekly Stock Activity</h3>
            <div className="h-80">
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
            <h3 className="text-lg font-semibold text-slate-900">Inventory Status by Category</h3>
            <div className="h-80">
              <Bar
                data={barData}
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
      {role === "warehouse" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Today's Tasks</h3>
            <div className="mt-3 space-y-3">
              {warehouseTasks.map((task) => (
                <div key={task.label} className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-4 py-3">
                  <div className="flex items-center gap-3">
                    {task.icon}
                    <div>
                      <p className={`text-sm font-semibold text-slate-900 ${task.done ? "line-through text-slate-400" : ""}`}>{task.label}</p>
                      <p className="text-xs text-slate-500">{task.time}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-semibold ${
                      task.status === "high" ? "bg-rose-50 text-rose-600" : task.status === "medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4 bg-amber-50 border border-amber-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock3 className="h-5 w-5 text-amber-600" />
                <h3 className="text-lg font-semibold text-slate-900">Items Expiring Soon</h3>
              </div>
              <a href="/admin/inventory/expiry-alerts" className="text-sm font-semibold text-amber-700 hover:underline">
                View All Expiring Items
              </a>
            </div>
            <div className="mt-3 space-y-3">
              {warehouseExpiring.map((item) => (
                <div key={item.label} className="rounded-xl bg-white p-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                    <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">{item.days} days</span>
                  </div>
                  <p className="text-xs text-slate-600">Quantity: {item.qty}</p>
                  <p className="text-xs text-slate-600">Expires: {item.date}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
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
