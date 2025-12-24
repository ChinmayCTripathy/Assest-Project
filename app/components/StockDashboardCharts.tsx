"use client";

import { useMemo } from "react";
import { Card } from "@/app/components/Card";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend } from "chart.js";
import { Line, Pie } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend);

type StockStatusPoint = { month: string; inStock: number; lowStock: number; overstock: number };
type DistributionPoint = { label: string; value: number };

type Props = {
  stockStatusTrend: StockStatusPoint[];
  distribution: DistributionPoint[];
};

export default function StockDashboardCharts({ stockStatusTrend, distribution }: Props) {
  const lineData = useMemo(() => {
    const fallbackLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const labels = stockStatusTrend.length ? stockStatusTrend.map((s) => s.month) : fallbackLabels;
    const empty = new Array(labels.length).fill(0);
    return {
      labels,
      datasets: [
        {
          label: "In Stock",
          data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.inStock) : empty,
          borderColor: "#2563eb",
          backgroundColor: "#2563eb",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Low Stock",
          data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.lowStock) : empty,
          borderColor: "#f97316",
          backgroundColor: "#f97316",
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Overstock",
          data: stockStatusTrend.length ? stockStatusTrend.map((s) => s.overstock) : empty,
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    };
  }, [stockStatusTrend]);

  const pieData = useMemo(() => {
    if (!distribution.length) {
      return {
        labels: ["No Data"],
        datasets: [{ data: [1], backgroundColor: ["#e2e8f0"] }],
      };
    }
    return {
      labels: distribution.map((d) => `${d.label}: ${d.value}%`),
      datasets: [
        {
          data: distribution.map((d) => d.value),
          backgroundColor: ["#2563eb", "#10b981", "#f59e0b", "#a855f7", "#ef4444"],
        },
      ],
    };
  }, [distribution]);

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
  );
}
