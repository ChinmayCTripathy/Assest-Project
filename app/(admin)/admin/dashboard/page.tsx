import { Card } from "@/app/components/Card";
import KpiStat from "@/app/components/KpiStat";
import PageHeader from "@/app/components/PageHeader";
import { Warehouse, LineChart, Wrench, FileText, Bot, Settings as SettingsIcon } from "lucide-react";

export default function AdminDashboardPage() {
  const kpis = [
    { label: "Total Assets", value: "2,847", helper: "+12.5%" },
    { label: "Inventory Value", value: "₹45.2M", helper: "+8.2%" },
    { label: "Upcoming AMC", value: "23", helper: "Next 30 days" },
    { label: "Low Stock Alerts", value: "15", helper: "Requires action" },
    { label: "Fraud Risk Alerts", value: "3", helper: "High priority" },
  ];

  const quickAccess = [
    { title: "Inventory", description: "Manage stock & warehouse", icon: Warehouse, tone: "bg-blue-50 text-blue-700" },
    { title: "AI Analytics", description: "Predictions & insights", icon: LineChart, tone: "bg-emerald-50 text-emerald-700" },
    { title: "Maintenance", description: "AMC & service tracking", icon: Wrench, tone: "bg-amber-50 text-amber-700" },
    { title: "Audit & Reports", description: "Generate & view reports", icon: FileText, tone: "bg-indigo-50 text-indigo-700" },
    { title: "AI Assistant", description: "Chatbot & voice support", icon: Bot, tone: "bg-pink-50 text-pink-700" },
    { title: "Settings", description: "Users & configuration", icon: SettingsIcon, tone: "bg-slate-50 text-slate-700" },
  ];

  const aiPreview = [
    { title: "Demand Forecast", text: "Demand expected to increase by 25% next month", action: "View Details →" },
    { title: "Expiry Prediction", text: "12 items at risk of expiring in the next 2 weeks", action: "View Items →" },
    { title: "Maintenance Alert", text: "5 assets showing signs of potential breakdown", action: "Schedule Service →" },
  ];

  const recentActivities = [
    { title: "Asset Added", detail: "MRI Scanner - Unit 5", time: "10 mins ago" },
    { title: "Low Stock Alert", detail: "Surgical Gloves", time: "25 mins ago" },
    { title: "AMC Scheduled", detail: "X-Ray Machine - ICU", time: "1 hour ago" },
    { title: "Fraud Alert", detail: "Unauthorized movement detected", time: "2 hours ago" },
    { title: "Stock In", detail: "Medical Supplies - Batch 234", time: "3 hours ago" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Admin Dashboard" subtitle="Welcome back! Here's your asset management overview" />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <KpiStat key={kpi.label} label={kpi.label} value={kpi.value} helper={kpi.helper} />
        ))}
      </div>

      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Quick Access</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {quickAccess.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-slate-900">AI Insights Preview</h3>
          <div className="mt-3 space-y-3">
            {aiPreview.map((item) => (
              <div key={item.title} className="rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-inner">
                <p className="font-semibold text-slate-900">{item.title}</p>
                <p className="text-sm text-slate-600">{item.text}</p>
                <button className="mt-2 text-sm font-semibold text-orange-600">{item.action}</button>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-slate-900">Recent Activities</h3>
          <div className="mt-3 space-y-3">
            {recentActivities.map((item) => (
              <div key={item.title} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                <div>
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.detail}</p>
                </div>
                <p className="text-xs text-slate-500">{item.time}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
