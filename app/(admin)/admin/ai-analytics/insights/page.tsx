"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { useRouter } from "next/navigation";

export default function AiInsightsPage() {
  const router = useRouter();
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api";
  const apiUrl = base.replace(/\/+$/, "");

  const [data, setData] = useState<{
    aiInsightKpis: any[];
    aiInsightCards: any[];
    aiModelPerformance: any[];
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${apiUrl}/analytics/dashboard`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "Authorization": `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, [apiUrl]);

  if (!data) return <div className="p-8 text-center text-slate-500">Loading AI Insights...</div>;

  return (
    <div className="space-y-4">
      <PageHeader title="AI Insights" subtitle="AI-powered analytics and predictions for smarter asset management" backHref="/admin/dashboard" />
      <div className="grid gap-4 md:grid-cols-3">
        {data.aiInsightKpis.filter(k => k.label !== "Prediction Accuracy").map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{kpi.value}</p>
            <p className="text-xs text-emerald-600">{kpi.delta}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 grid-cols-1">
        {data.aiInsightCards.map((card) => (
          <Card key={card.title} className="p-6 transition-all hover:shadow-md border border-slate-200">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="text-lg font-bold text-slate-800">{card.title}</p>
              </div>
              <p className="text-slate-600 leading-relaxed">{card.text}</p>

              <div className="mt-2 pt-4 border-t border-slate-100 flex justify-end">
                <button
                  className="px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-2"
                  onClick={() => {
                    const map: Record<string, string> = {
                      "Demand Forecast Analysis": "/admin/analytics/forecast",
                      "Breakdown Prediction": "/admin/analytics/breakdown-prediction",
                      "Maintenance Prediction": "/admin/ai-analytics/maintenance-prediction",
                      "Fraud Detection": "/admin/ai-analytics/fraud-detection",
                    };
                    const target = map[card.title] || "/admin/ai-analytics/insights";
                    router.push(target);
                  }}
                >
                  View Analysis <span aria-hidden="true">&rarr;</span>
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
