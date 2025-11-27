import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { amcList } from "@/lib/mockData/maintenance";

export default function AmcListPage() {
  const summary = [
    { label: "Total AMCs", value: 4 },
    { label: "Active Contracts", value: 2 },
    { label: "Expiring Soon", value: 1 },
    { label: "Expired", value: 1 },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="AMC List" subtitle="Annual Maintenance Contracts overview" backHref="/admin/dashboard" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">AMC Contracts ({amcList.length})</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2">Vendor</th>
                <th className="px-2 py-2">Start Date</th>
                <th className="px-2 py-2">End Date</th>
                <th className="px-2 py-2">Days Left</th>
                <th className="px-2 py-2">Annual Cost</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {amcList.map((amc) => (
                <tr key={amc.asset} className="text-slate-800">
                  <td className="px-2 py-2">{amc.asset}</td>
                  <td className="px-2 py-2">{amc.vendor}</td>
                  <td className="px-2 py-2">{amc.start}</td>
                  <td className="px-2 py-2">{amc.end}</td>
                  <td className="px-2 py-2">{amc.daysLeft}</td>
                  <td className="px-2 py-2">{amc.cost}</td>
                  <td className="px-2 py-2">
                    <Badge label={amc.status} tone={amc.status.includes("expired") ? "critical" : amc.status.includes("expiring") ? "high" : "low"} />
                  </td>
                  <td className="px-2 py-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                      {amc.status === "expired" ? "Renew" : "View Details"}
                    </button>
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
