import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { expiryPrediction } from "@/lib/mockData/analytics";

export default function ExpiryPredictionPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Expiry Prediction" subtitle="AI-powered expiry risk analysis" backHref="/admin/ai-analytics/insights" />
      <div className="grid gap-4 md:grid-cols-3">
        {expiryPrediction.cards.map((card) => (
          <Card key={card.title} className="p-4" >
            <p className="text-sm font-semibold text-slate-700">{card.title}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
            <p className="text-sm text-slate-600">{card.detail}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span>⚠️</span> Weekly Expiry Risk Forecast
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {expiryPrediction.weekly.map((week) => (
            <div key={week.week} className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-2">
              <p className="font-semibold text-slate-900">{week.week}</p>
              <div className="space-y-1 text-sm text-slate-700">
                <div className="flex items-center justify-between">
                  <span>Critical</span>
                  <Badge label={String(week.critical)} tone="critical" />
                </div>
                <div className="flex items-center justify-between">
                  <span>High</span>
                  <Badge label={String(week.high)} tone="high" />
                </div>
                <div className="flex items-center justify-between">
                  <span>Medium</span>
                  <Badge label={String(week.medium)} tone="medium" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
