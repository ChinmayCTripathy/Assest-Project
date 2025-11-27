"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import KpiStat from "@/app/components/KpiStat";
import PageHeader from "@/app/components/PageHeader";
import { Warehouse, LineChart, Wrench, FileText, Bot, Settings as SettingsIcon, PackageSearch, Clock3, AlertTriangle, ArrowUpRight, ArrowDownRight, CheckCircle2, Activity, Clock } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend } from "chart.js";
import { Line, Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend);

export default function AdminDashboardPage() {
  const [role, setRole] = useState<"admin" | "warehouse">("admin");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = sessionStorage.getItem("userRole");
    if (stored === "warehouse") setRole("warehouse");
  }, []);

  const kpis =
    role === "warehouse"
      ? [
          { label: "Stock In (Today)", value: "127", helper: "+15.2%" },
          { label: "Stock Out (Today)", value: "94", helper: "+8.5%" },
          { label: "Items Expiring Soon", value: "23", helper: "Next 30 days" },
          { label: "Slow-Moving Items", value: "18", helper: ">90 days" },
        ]
      : [
          { label: "Total Assets", value: "2,847", helper: "+12.5%" },
          { label: "Inventory Value", value: "₹45.2M", helper: "+8.2%" },
          { label: "Upcoming AMC", value: "23", helper: "Next 30 days" },
          { label: "Low Stock Alerts", value: "15", helper: "Requires action" },
          { label: "Fraud Risk Alerts", value: "3", helper: "High priority" },
        ];

  const quickAccess =
    role === "warehouse"
      ? [
          { title: "Inventory Management", description: "Stock tracking, alerts & warehouse operations", icon: Warehouse, tone: "bg-blue-50 text-blue-700" },
          { title: "Asset Management", description: "View assets, scan items & track movement", icon: Bot, tone: "bg-emerald-50 text-emerald-700" },
        ]
      : [
          { title: "Inventory", description: "Manage stock & warehouse", icon: Warehouse, tone: "bg-blue-50 text-blue-700" },
          { title: "AI Analytics", description: "Predictions & insights", icon: LineChart, tone: "bg-emerald-50 text-emerald-700" },
          { title: "Maintenance", description: "AMC & service tracking", icon: Wrench, tone: "bg-amber-50 text-amber-700" },
          { title: "Audit & Reports", description: "Generate & view reports", icon: FileText, tone: "bg-indigo-50 text-indigo-700" },
          { title: "AI Assistant", description: "Chatbot & voice support", icon: Bot, tone: "bg-pink-50 text-pink-700" },
          { title: "Settings", description: "Users & configuration", icon: SettingsIcon, tone: "bg-slate-50 text-slate-700" },
        ];

  const aiPreview = [
    { title: "Demand Forecast", text: "Demand expected to increase by 25% next month", action: "View Details →" },
    { title: "Expiry Prediction", text: "12 items at risk of expiring in the next 2 weeks", action: "View Items →" },
    { title: "Maintenance Alert", text: "5 assets showing signs of potential breakdown", action: "Schedule Service →" },
  ];

  const recentActivities = [
    { title: "Asset Added", detail: "MRI Scanner - Unit 5", time: "10 mins ago" },
    { title: "Low Stock Alert", detail: "Surgical Gloves", time: "25 mins ago" },
    { title: "AMC Scheduled", detail: "X-Ray Machine - ICU", time: "1 hour ago" },
    { title: "Fraud Alert", detail: "Unauthorized movement detected", time: "2 hours ago" },
    { title: "Stock In", detail: "Medical Supplies - Batch 234", time: "3 hours ago" },
  ];

  const warehouseTasks = [
    { label: "Receive medical supplies shipment", time: "09:00 AM", status: "high", done: true, icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" /> },
    { label: "Process stock out for Ward A", time: "10:30 AM", status: "high", done: true, icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" /> },
    { label: "Quality check - Pharmaceutical batch", time: "02:00 PM", status: "high", done: false, icon: <Activity className="h-5 w-5 text-blue-600" /> },
    { label: "Update inventory counts", time: "04:00 PM", status: "medium", done: false, icon: <Clock className="h-5 w-5 text-slate-600" /> },
    { label: "Label and organize new equipment", time: "05:00 PM", status: "low", done: false, icon: <Clock className="h-5 w-5 text-slate-600" /> },
  ];

  const warehouseExpiring = [
    { label: "Surgical Gloves (Box)", qty: "45 units", date: "2025-12-15", days: 25 },
    { label: "Saline Solution 500ml", qty: "120 units", date: "2025-12-20", days: 30 },
    { label: "Bandages (Sterile)", qty: "80 units", date: "2025-12-08", days: 18 },
  ];

  const lineData = useMemo(
    () => ({
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      datasets: [
        {
          label: "Stock In",
          data: [120, 135, 145, 125, 123, 80, 42],
          borderColor: "#10b981",
          backgroundColor: "#10b981",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Stock Out",
          data: [95, 112, 110, 120, 90, 68, 32],
          borderColor: "#2563eb",
          backgroundColor: "#2563eb",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    }),
    []
  );

  const barData = useMemo(
    () => ({
      labels: ["Pharmaceuticals", "Equipment", "Consumables", "Other"],
      datasets: [
        {
          label: "In Stock",
          data: [1150, 340, 1950, 420],
          backgroundColor: "#10b981",
        },
        {
          label: "Low Stock",
          data: [20, 5, 35, 10],
          backgroundColor: "#f59e0b",
        },
        {
          label: "Overstock",
          data: [10, 2, 15, 5],
          backgroundColor: "#2563eb",
        },
      ],
    }),
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={role === "warehouse" ? "Warehouse Dashboard" : "Admin Dashboard"}
        subtitle={role === "warehouse" ? "Inventory operations and daily workload overview" : "Welcome back! Here's your asset management overview"}
      />

      <div className={`grid gap-4 ${role === "warehouse" ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-5"}`}>
        {kpis.map((kpi) => (
          <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} helper={kpi.helper} />
        ))}
      </div>

      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Quick Access</h3>
        <div className={`mt-3 grid gap-3 ${role === "warehouse" ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
          {quickAccess.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {role !== "warehouse" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">AI Insights Preview</h3>
            <div className="mt-3 space-y-3">
              {aiPreview.map((item) => (
                <div key={item.title} className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-inner">
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.text}</p>
                  <button className="mt-2 text-sm font-semibold text-orange-600">{item.action}</button>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Recent Activities</h3>
            <div className="mt-3 space-y-3">
              {recentActivities.map((item) => (
                <div key={item.title} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-sm text-slate-600">{item.detail}</p>
                  </div>
                  <p className="text-xs text-slate-500">{item.time}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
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
    </div>
  );
}
