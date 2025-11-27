import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { fraudDetection } from "@/lib/mockData/analytics";

export default function FraudDetectionPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Fraud Detection" subtitle="AI-powered anomaly and fraud detection system" backHref="/admin/ai-analytics/insights" />
      <div className="grid gap-4 md:grid-cols-4">
        {fraudDetection.summary.map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
            {item.detail && <p className="text-xs text-rose-600">{item.detail}</p>}
          </Card>
        ))}
      </div>
      <div className="space-y-3">
        {fraudDetection.alerts.map((alert, idx) => (
          <Card key={idx} className="border-2 border-rose-100 bg-rose-50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold text-slate-900">{alert.title}</p>
                <p className="text-sm text-slate-700">{alert.description}</p>
                <p className="text-sm text-slate-600">Asset: {alert.asset}</p>
                <p className="text-sm text-slate-600">Detected: {alert.detected} | Confidence: {alert.confidence}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge label={alert.status} tone={alert.status} />
                <Badge label={`${alert.priority} priority`} tone={alert.priority === "high" ? "critical" : "high"} />
                <button className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">Investigate</button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Card className="p-4 bg-slate-50">
        <h3 className="text-lg font-semibold text-slate-900">AI Detection Rules</h3>
        <div className="mt-2 grid gap-2 md:grid-cols-2 lg:grid-cols-4">
          {fraudDetection.rules.map((rule) => (
            <div key={rule} className="flex items-center justify-between rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm font-semibold text-slate-800">
              <span>{rule}</span>
              <Badge label="Active" tone="low" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
