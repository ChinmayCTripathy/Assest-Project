import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { lowStockItems } from "@/lib/mockData/inventory";

export default function LowStockAlertsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Low Stock Alerts" subtitle="Items that need restocking" backHref="/admin/inventory/stock-dashboard" />
      <Card className="border-2 border-rose-100 bg-rose-50 p-4">
        <div className="flex items-center gap-2 text-slate-900">
          <span className="text-lg text-rose-500">⚠️</span>
          <div>
            <p className="text-lg font-semibold">Low Stock Items ({lowStockItems.length})</p>
            <p className="text-sm text-rose-600">Require immediate restocking</p>
          </div>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-3 py-2">Item Name</th>
                <th className="px-3 py-2">Current Stock</th>
                <th className="px-3 py-2">Minimum Required</th>
                <th className="px-3 py-2">Reorder Point</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100">
              {lowStockItems.map((item) => (
                <tr key={item.name} className="text-slate-800">
                  <td className="px-3 py-3 font-semibold">{item.name}</td>
                  <td className="px-3 py-3 text-rose-600">{item.current}</td>
                  <td className="px-3 py-3">{item.min}</td>
                  <td className="px-3 py-3">{item.reorder}</td>
                  <td className="px-3 py-3">
                    <Badge label={item.status} tone={item.status} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <button className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Create PO</button>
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
