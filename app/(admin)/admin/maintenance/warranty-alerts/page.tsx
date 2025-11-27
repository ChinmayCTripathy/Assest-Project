import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { warrantyAlerts } from "@/lib/mockData/maintenance";

export default function WarrantyAlertsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Warranty Alerts" subtitle="Track warranty status for all assets" backHref="/admin/maintenance/amc-list" />
      <Card className="p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span>🛡️</span> Warranty Status
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2">Purchase Date</th>
                <th className="px-2 py-2">Warranty End</th>
                <th className="px-2 py-2">Days Left</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {warrantyAlerts.map((row) => (
                <tr key={row.asset} className="text-slate-800">
                  <td className="px-2 py-2 font-semibold">{row.asset}</td>
                  <td className="px-2 py-2">{row.purchase}</td>
                  <td className="px-2 py-2">{row.warrantyEnd}</td>
                  <td className="px-2 py-2">{row.daysLeft}</td>
                  <td className="px-2 py-2">
                    <Badge label={row.status} tone={row.status === "expired" ? "critical" : row.status === "expiring" ? "high" : "low"} />
                  </td>
                  <td className="px-2 py-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">View Details</button>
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
