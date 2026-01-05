"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";

type BreakdownData = {
  kpis: { label: string; value: number }[];
  risks: { asset: string; score: number; risk: string; department: string; action: string; reason: string; lastIncident: string }[];
};

export default function BreakdownPredictionPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [data, setData] = useState<BreakdownData | null>(null);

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

  // KPIs Mapping
  const predictedFailures = data.kpis.find(k => k.label.includes("Predicted Failures"))?.value || 0;
  const highRiskAssets = data.kpis.find(k => k.label.includes("High-Risk"))?.value || 0;
  const criticalDepts = data.kpis.find(k => k.label.includes("Critical Departments"))?.value || 0;

  // Risks Mapping
  const risks = data.risks || [];

  return (
    <div className="space-y-6 pb-20">
      <PageHeader title="Breakdown Prediction" subtitle="AI-powered failure prediction & prevention" backHref="/admin/ai-analytics/insights" />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4 bg-rose-50 border-rose-100">
          <p className="text-sm font-semibold text-rose-700">Predicted Failures (Month)</p>
          <p className="mt-2 text-3xl font-bold text-rose-900">{predictedFailures}</p>
        </Card>
        <Card className="p-4 bg-amber-50 border-amber-100">
          <p className="text-sm font-semibold text-amber-700">High-Risk Assets</p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{highRiskAssets}</p>
        </Card>
        <Card className="p-4 bg-blue-50 border-blue-100">
          <p className="text-sm font-semibold text-blue-700">Critical Departments</p>
          <p className="mt-2 text-3xl font-bold text-blue-900">{criticalDepts}</p>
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
                <th className="py-3 px-4">AI Analysis</th>
                <th className="py-3 px-4">Risk Level</th>
                <th className="py-3 px-4">Risk Score</th>
                <th className="py-3 px-4">Last Incident</th>
                <th className="py-3 px-4 w-1/4">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {risks.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{row.asset}</div>
                    <div className="text-xs text-slate-500">{row.department}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <span className="bg-slate-100 text-slate-700 text-xs px-2 py-1 rounded-full border border-slate-200">
                      {row.reason}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge label={row.risk} tone={row.risk === "critical" ? "critical" : row.risk === "high" ? "high" : "medium"} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className={`h-full ${row.score > 90 ? "bg-rose-500" : row.score > 75 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${row.score}%` }}></div>
                      </div>
                      <span className="text-xs font-semibold">{row.score}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-xs">
                    {new Date(row.lastIncident).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded inline-block border border-emerald-100">
                      💡 {row.action}
                    </p>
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
