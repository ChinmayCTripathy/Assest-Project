"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";

type BreakdownData = {
  kpis: { label: string; value: number }[];
  risks: { asset: string; score: number; risk: string; department: string; action: string }[];
};

export default function BreakdownPredictionPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [data, setData] = useState<{
    summary: { criticalCount: number; highCount: number; avgPredictionAccuracy: string; potentialDowntimeSavedHours: number };
    assets: any[];
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/maintenance/breakdown-prediction`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  if (!data) return <div className="p-8 text-center">Loading AI predictions...</div>;

  return (
    <div className="space-y-6 pb-20">
      <PageHeader title="Breakdown Prediction" subtitle="AI-powered failure prediction & prevention" backHref="/admin/ai-analytics/insights" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4 bg-rose-50 border-rose-100">
          <p className="text-sm font-semibold text-rose-700">Critical Risks</p>
          <p className="mt-2 text-3xl font-bold text-rose-900">{data.summary.criticalCount}</p>
        </Card>
        <Card className="p-4 bg-amber-50 border-amber-100">
          <p className="text-sm font-semibold text-amber-700">High Risks</p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{data.summary.highCount}</p>
        </Card>
        <Card className="p-4 bg-emerald-50 border-emerald-100">
          <p className="text-sm font-semibold text-emerald-700">Prediction Accuracy</p>
          <p className="mt-2 text-3xl font-bold text-emerald-900">{data.summary.avgPredictionAccuracy}</p>
        </Card>
        <Card className="p-4 bg-blue-50 border-blue-100">
          <p className="text-sm font-semibold text-blue-700">Downtime Saved (Est)</p>
          <p className="mt-2 text-3xl font-bold text-blue-900">{data.summary.potentialDowntimeSavedHours}h</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-4">
          <span>🧠</span> AI Failure Insights
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-slate-500">
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Risk Level</th>
                <th className="py-3 px-4">Failure Prob.</th>
                <th className="py-3 px-4">Est. Days to Fail</th>
                <th className="py-3 px-4 w-1/3">AI Rationale & Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.assets.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {row.name}
                    <div className="text-xs text-slate-400 font-normal">{row.id}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{row.category}</td>
                  <td className="py-3 px-4">
                    <Badge label={row.risk} tone={row.risk === "Critical" ? "critical" : row.risk === "High" ? "high" : row.risk === "Medium" ? "medium" : "success"} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className={`h-full ${row.probability > 70 ? "bg-rose-500" : row.probability > 40 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${row.probability}%` }}></div>
                      </div>
                      <span className="text-xs font-semibold">{row.probability}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-700">{row.days} days</td>
                  <td className="py-3 px-4">
                    <p className="text-xs text-slate-800 font-medium mb-1">{row.rationale}</p>
                    <p className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded inline-block">💡 {row.recommendation}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
