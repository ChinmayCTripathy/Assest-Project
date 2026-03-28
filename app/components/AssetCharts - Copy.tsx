"use client";

import { Bar, Pie } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export function AssetUsageChart({ usage }: { usage: number[] }) {
  const barData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    datasets: [
      {
        label: "Assets Added",
        data: usage,
        backgroundColor: "rgba(47, 112, 246, 0.7)",
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="card h-[320px] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">Asset Usage</h3>
        <span className="text-xs uppercase tracking-wide text-slate-400">Jan - Dec</span>
      </div>
      <Bar
        data={barData}
        style={{ height: "240px" }}
        options={{
          plugins: { legend: { display: false } },
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { ticks: { stepSize: 5 } } },
        }}
      />
    </div>
  );
}

export function AssetStatusChart({ status }: { status: { label: string; value: number }[] }) {
  const pieData = {
    labels: status.map((s) => s.label),
    datasets: [
      {
        data: status.map((s) => s.value),
        backgroundColor: ["#2e70f6", "#f59e0b", "#0ea5e9", "#cbd5e1"],
      },
    ],
  };

  return (
    <div className="card h-[320px] p-4">
      <h3 className="text-sm font-semibold text-slate-700">Asset Status</h3>
      <Pie
        data={pieData}
        style={{ height: "240px" }}
        options={{
          plugins: { legend: { position: "right" } },
          responsive: true,
          maintainAspectRatio: false,
        }}
      />
    </div>
  );
}

// Backward-compatible default export (not used in layout but kept if needed)
export default function AssetCharts(props: { usage: number[]; status: { label: string; value: number }[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <AssetUsageChart usage={props.usage} />
      <AssetStatusChart status={props.status} />
    </div>
  );
}
