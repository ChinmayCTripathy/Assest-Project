import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { maintenancePrediction } from "@/lib/mockData/analytics";
import { useRouter } from "next/navigation";

export default function MaintenancePredictionPage() {
  const router = useRouter();
  return (
    <div className="space-y-4">
      <PageHeader title="Maintenance Prediction" subtitle="AI-powered asset failure prediction" backHref="/admin/ai-analytics/insights" />
      <div className="grid gap-4 md:grid-cols-4">
        {maintenancePrediction.summary.map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
          </Card>
        ))}
      </div>
      <div className="space-y-3">
        {maintenancePrediction.assets.map((asset) => (
          <Card key={asset.name} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold text-slate-900">{asset.name}</p>
                <p className="text-sm text-slate-600">{asset.note}</p>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
                  <div className="h-2 rounded-full" style={{ width: `${asset.probability}%`, backgroundColor: asset.risk.includes("High") ? "#ef4444" : asset.risk.includes("Medium") ? "#f97316" : "#2563eb" }}></div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-800">Failure Probability</p>
                <p className="text-lg font-bold text-slate-900">{asset.probability}%</p>
                <p className="text-sm text-slate-600">Estimated Days to Failure</p>
                <p className="text-lg font-bold text-slate-900">{asset.days} days</p>
                <Badge label={asset.risk} tone={asset.risk.toLowerCase().includes("high") ? "critical" : asset.risk.toLowerCase().includes("medium") ? "high" : "low"} />
                <button
                  className="mt-2 rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  onClick={() => router.push("/admin/maintenance/schedule-service")}
                >
                  Schedule Service
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
