import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

export default function GenerateReportPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Generate Report" subtitle="Create custom reports for analysis" backHref="/admin/dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Report Configuration</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-sm font-semibold text-slate-800">Report Type *</label>
              <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option>Select report type</option>
                <option>Activity</option>
                <option>Inventory</option>
                <option>Maintenance</option>
                <option>Financial</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Department</label>
              <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option>All departments</option>
              </select>
            </div>
            {[
              "From Date *",
              "To Date *",
            ].map((label) => (
              <div key={label}>
                <label className="text-sm font-semibold text-slate-800">{label}</label>
                <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="mm/dd/yyyy" />
              </div>
            ))}
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-slate-800">Include in Report</p>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              {[
                "Executive Summary",
                "Detailed Breakdown",
                "Charts and Graphs",
                "AI Recommendations",
              ].map((item) => (
                <label key={item} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" defaultChecked className="rounded border-slate-300" />
                  {item}
                </label>
              ))}
            </div>
          </div>
          <button className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Generate Report</button>
        </Card>
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-slate-900">Quick Reports</h3>
          <div className="mt-3 space-y-2">
            {[
              "Today's Activity Report",
              "Monthly Summary",
              "Asset Valuation Report",
            ].map((btn) => (
              <button key={btn} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
                {btn}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
