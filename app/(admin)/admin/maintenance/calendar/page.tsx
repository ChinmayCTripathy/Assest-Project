import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { maintenanceTasks } from "@/lib/mockData/maintenance";

export default function MaintenanceCalendarPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Maintenance Calendar" subtitle="Scheduled maintenance and service tasks" backHref="/admin/maintenance/amc-list" />
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Upcoming Maintenance Tasks</h3>
        <div className="mt-3 space-y-3">
          {maintenanceTasks.map((task) => (
            <div key={task.asset} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{task.asset}</p>
                <p className="text-xs text-slate-600">{task.task}</p>
                <p className="text-xs text-slate-500">{task.date}</p>
              </div>
              <Badge label={task.priority} tone={task.priority === "high" ? "critical" : "high"} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
