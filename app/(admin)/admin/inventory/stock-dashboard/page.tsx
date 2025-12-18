"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockDashboard as stockDashboardMock } from "@/lib/mockData/inventory";
import { Box, AlertCircle, ArrowUpRightSquare, TrendingUp, ArrowUpRight, ArrowDownRight, Clock3 } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend } from "chart.js";
import { Line, Pie } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend);

const badgeBase = "inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold";

export default function StockDashboardPage() {
  const [totals, setTotals] = useState(stockDashboardMock.totals);
  const [stockStatusTrend, setStockStatusTrend] = useState(stockDashboardMock.stockStatusTrend);
  const [distribution, setDistribution] = useState(stockDashboardMock.distribution);
  const [expiryCount, setExpiryCount] = useState(0);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const formatValue = (val: number) => {
    if (!val) return "₹0";
    const crore = 10000000;
    const lakh = 100000;
    if (val >= crore) return `₹${(val / crore).toFixed(1)} Cr`;
    if (val >= lakh) return `₹${(val / lakh).toFixed(1)} L`;
    return `₹${val.toLocaleString("en-IN")}`;
  };

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/stock-dashboard`, { headers: { "ngrok-skip-browser-warning": "true" } });
        if (!res.ok) return;
        const data = await res.json();
        setTotals({
          items: data.totals?.totalItems ?? totals.items,
          lowStock: data.totals?.lowStock ?? totals.lowStock,
          overstock: data.totals?.overstock ?? totals.overstock,
          value: data.totals?.stockValue ?? totals.value,
          delta: stockDashboardMock.totals.delta,
        } as any);
        if (data.stockStatusTrend) setStockStatusTrend(data.stockStatusTrend);
        if (data.distribution) setDistribution(data.distribution);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const lineData = useMemo(
    () => ({
      labels: stockStatusTrend.map((s) => s.month),
      datasets: [
        {
          label: "In Stock",
          data: stockStatusTrend.map((s) => s.inStock),
          borderColor: "#2563eb",
          backgroundColor: "#2563eb",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Low Stock",
          data: stockStatusTrend.map((s) => s.lowStock),
          borderColor: "#f97316",
          backgroundColor: "#f97316",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Overstock",
          data: stockStatusTrend.map((s) => s.overstock),
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    }),
    [stockStatusTrend]
  );

  const pieData = useMemo(
    () => ({
      labels: distribution.map((d) => `${d.label}: ${d.value}%`),
      datasets: [
        {
          data: distribution.map((d) => d.value),
          backgroundColor: ["#2563eb", "#10b981", "#f59e0b", "#a855f7", "#ef4444"],
        },
      ],
    }),
    [distribution]
  );

  useEffect(() => {
    const loadExpiry = async () => {
      try {
        const res = await fetch(`${base}/inventory/expiry-alerts`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setExpiryCount(data?.items?.length || 0);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) loadExpiry();
  }, [base]);

  const kpis = [
    { label: "Total Items", value: totals.items, helper: "", icon: <Box className="h-5 w-5 text-blue-600" />, href: "/admin/inventory/warehouse-inventory" },
    { label: "Low Stock Items", value: totals.lowStock, helper: "Needs attention", icon: <AlertCircle className="h-5 w-5 text-rose-600" />, href: "/admin/inventory/low-stock-alerts" },
    { label: "Expiring Soon", value: expiryCount, helper: "Expiring in next 30 days", icon: <Clock3 className="h-5 w-5 text-amber-600" />, href: "/admin/inventory/expiry-alerts" },
    { label: "Overstock Items", value: totals.overstock, helper: "Consider redistribution", icon: <ArrowUpRightSquare className="h-5 w-5 text-amber-600" />, href: "/admin/inventory/overstock-alerts" },
    { label: "Stock Value", value: formatValue(totals.value as any), helper: totals.delta, icon: <TrendingUp className="h-5 w-5 text-emerald-600" />, href: "/admin/inventory/warehouse-inventory" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Stock Dashboard" subtitle="Real-time inventory status and analytics" backHref="/admin/dashboard" />

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/inventory/stock-in" className={`${badgeBase} bg-emerald-600 text-white cta-button`}>
          <ArrowUpRight className="h-4 w-4" /> Stock In
        </Link>
        <Link href="/admin/inventory/stock-out" className={`${badgeBase} bg-blue-600 text-white cta-button`}>
          <ArrowDownRight className="h-4 w-4" /> Stock Out
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="block">
            <Card className="p-4 hover:ring-2 hover:ring-blue-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                {kpi.icon}
                <span>{kpi.label}</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{kpi.value}</p>
              <p className="text-xs text-slate-500">{kpi.helper}</p>
            </Card>
          </Link>
        ))}
      </div>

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
              data={pieData}
              options={{
                plugins: { legend: { position: "right" } },
                responsive: true,
                maintainAspectRatio: false,
              }}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
