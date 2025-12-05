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
  const [data, setData] = useState<BreakdownData>({ kpis: [], risks: [] });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/maintenance/breakdown-prediction`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const json = await res.json();
        setData(json || { kpis: [], risks: [] });
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  return (
    <div className="space-y-4">
      <PageHeader title="Breakdown Prediction" subtitle="AI-powered asset failure prediction" backHref="/admin/ai-analytics/insights" />

      <div className="grid gap-4 md:grid-cols-3">
        {data.kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{kpi.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span>🛠️</span> High-Risk Assets
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-3">Asset</th>
                <th className="py-2 pr-3">Department</th>
                <th className="py-2 pr-3">Risk Score</th>
                <th className="py-2 pr-3">Risk Level</th>
                <th className="py-2 pr-3">Suggested Action</th>
              </tr>
            </thead>
            <tbody>
              {data.risks.map((row) => (
                <tr key={row.asset} className="border-b border-slate-100">
                  <td className="py-2 pr-3 font-semibold text-slate-800">{row.asset}</td>
                  <td className="py-2 pr-3">{row.department}</td>
                  <td className="py-2 pr-3">{row.score}</td>
                  <td className="py-2 pr-3">
                    <Badge label={row.risk} tone={row.risk === "critical" ? "critical" : row.risk === "high" ? "high" : "medium"} />
                  </td>
                  <td className="py-2 pr-3 text-slate-700">{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
