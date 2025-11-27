import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Wrench } from "lucide-react";

export default function BreakdownPredictionPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Breakdown Prediction" subtitle="AI-powered asset failure prediction" backHref="/admin/maintenance/amc-list" />
      <Card className="p-6">
        <div className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Wrench className="h-5 w-5" /> Predictive Analysis
        </div>
        <p className="mt-3 text-sm text-slate-700">Breakdown prediction details – Similar to Maintenance Prediction component.</p>
      </Card>
    </div>
  );
}
