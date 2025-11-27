import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { demandForecast } from "@/lib/mockData/analytics";

export default function DemandForecastPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Demand Forecast" subtitle="AI-powered demand prediction for inventory planning" backHref="/admin/ai-analytics/insights" />
      <div className="grid gap-4 md:grid-cols-3">
        {demandForecast.kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{kpi.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{kpi.value}</p>
            <p className="text-xs text-emerald-600">{kpi.subtitle}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Demand Trend & Forecast</h3>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-700 md:grid-cols-4">
          {demandForecast.trend.map((row) => (
            <div key={row.month} className="rounded-lg border border-slate-100 bg-slate-50 p-2">
              <p className="font-semibold">{row.month}</p>
              <p className="text-xs text-blue-600">Actual: {row.actual || "-"}</p>
              <p className="text-xs text-emerald-600">Predicted: {row.predicted}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Category-wise Demand Forecast</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {demandForecast.categories.map((cat) => (
            <div key={cat.name} className="rounded-xl border border-slate-100 bg-white px-4 py-3">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-900">{cat.name}</p>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">{cat.delta}</span>
              </div>
              <p className="text-sm text-slate-600">Current Demand {cat.current} units/month</p>
              <p className="text-sm font-semibold text-slate-800">Predicted {cat.predicted} units/month</p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-blue-600" style={{ width: `${(cat.current / cat.predicted) * 100}%` }}></div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
