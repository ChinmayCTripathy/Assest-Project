 "use client";

import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { aiInsightCards, aiInsightKpis, aiModelPerformance } from "@/lib/mockData/analytics";
import { useRouter } from "next/navigation";

export default function AiInsightsPage() {
  const router = useRouter();

  return (
    <div className="space-y-4">
      <PageHeader title="AI Insights" subtitle="AI-powered analytics and predictions for smarter asset management" backHref="/admin/dashboard" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {aiInsightKpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{kpi.value}</p>
            <p className="text-xs text-emerald-600">{kpi.delta}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {aiInsightCards.map((card) => (
          <Card key={card.title} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-lg font-semibold text-slate-900">{card.title}</p>
              <p className="text-sm text-slate-500">Confidence: {card.confidence}%</p>
            </div>
            <p className="mt-2 text-sm text-slate-700">{card.text}</p>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-blue-500"
                style={{ width: `${card.confidence}%`, backgroundColor: card.color === "orange" ? "#f97316" : card.color === "red" ? "#ef4444" : card.color === "purple" ? "#8b5cf6" : "#2563eb" }}
              />
            </div>
            <button
              className="mt-3 text-sm font-semibold text-slate-700"
              onClick={() => {
                const map: Record<string, string> = {
                  "Demand Forecast Analysis": "/admin/ai-analytics/demand-forecast",
                  "Expiry Risk Prediction": "/admin/ai-analytics/expiry-prediction",
                  "Maintenance Forecast": "/admin/ai-analytics/maintenance-prediction",
                  "Fraud Detection": "/admin/ai-analytics/fraud-detection",
                };
                const target = map[card.title] || "/admin/ai-analytics/insights";
                router.push(target);
              }}
            >
              View Details →
            </button>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">AI Model Performance</h3>
        <div className="mt-3 space-y-3">
          {aiModelPerformance.map((model) => (
            <div key={model.name} className="space-y-1">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-800">
                <span>{model.name}</span>
                <span>{model.accuracy}% Accuracy</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100">
                <div className="h-2 rounded-full" style={{ width: `${model.accuracy}%`, backgroundColor: model.color }}></div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
