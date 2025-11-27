import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

const logEntries = [
  { time: "2025-11-20 14:35:22", user: "John Doe", action: "Asset Added", details: "MRI Scanner - Unit 5", ip: "192.168.1.105" },
  { time: "2025-11-20 13:20:15", user: "Jane Smith", action: "Stock Out", details: "Medical Supplies - 50 units", ip: "192.168.1.112" },
  { time: "2025-11-20 11:45:30", user: "Admin User", action: "User Created", details: "New warehouse staff added", ip: "192.168.1.100" },
  { time: "2025-11-20 10:15:45", user: "Auditor", action: "Report Generated", details: "Monthly Asset Report", ip: "192.168.1.120" },
  { time: "2025-11-20 09:30:00", user: "Tech Team", action: "Asset Movement", details: "X-Ray Machine moved to ICU", ip: "192.168.1.115" },
];

export default function AuditLogPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Audit Log" subtitle="Complete activity log for compliance and tracking" backHref="/admin/audit-reports/generate-report" />
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <input className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Search logs..." />
          <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Filters</button>
        </div>
      </Card>
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Activity Log ({logEntries.length} entries)</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Timestamp</th>
                <th className="px-2 py-2">User</th>
                <th className="px-2 py-2">Action</th>
                <th className="px-2 py-2">Details</th>
                <th className="px-2 py-2">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logEntries.map((entry) => (
                <tr key={entry.time} className="text-slate-800">
                  <td className="px-2 py-2">{entry.time}</td>
                  <td className="px-2 py-2">{entry.user}</td>
                  <td className="px-2 py-2">{entry.action}</td>
                  <td className="px-2 py-2">{entry.details}</td>
                  <td className="px-2 py-2">{entry.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
