import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { movementLog, movementTimeline } from "@/lib/mockData/assets";
import { Badge } from "@/app/components/Badge";

export default function MovementHistoryPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Asset Movement History" subtitle="Track all movements for asset" backHref="/admin/dashboard" />
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Movement Timeline</h3>
        <div className="mt-4 relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-blue-200" />
          <div className="space-y-4">
            {movementTimeline.map((item, idx) => (
              <div key={idx} className="relative ml-8 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <span className="absolute -left-6 top-5 h-3 w-3 rounded-full bg-blue-600 border-4 border-white shadow" />
                <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                  <span>{item.title}</span>
                  <span className="text-slate-500">{item.time}</span>
                </div>
                <p className="text-sm text-slate-600">{item.description}</p>
                <Badge label={item.status} tone="low" />
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Detailed Movement Log</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Date & Time</th>
                <th className="px-2 py-2">From</th>
                <th className="px-2 py-2">To</th>
                <th className="px-2 py-2">Moved By</th>
                <th className="px-2 py-2">Reason</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movementLog.map((row, idx) => (
                <tr key={idx} className="text-slate-800">
                  <td className="px-2 py-2">{row.date}</td>
                  <td className="px-2 py-2">{row.from}</td>
                  <td className="px-2 py-2">{row.to}</td>
                  <td className="px-2 py-2">{row.by}</td>
                  <td className="px-2 py-2">{row.reason}</td>
                  <td className="px-2 py-2">
                    <Badge label={row.status} tone="low" />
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
