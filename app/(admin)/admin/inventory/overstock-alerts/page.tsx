import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { overstockItems } from "@/lib/mockData/inventory";

export default function OverstockAlertsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Overstock Alerts" subtitle="Items exceeding optimal stock levels" backHref="/admin/inventory/stock-dashboard" />
      <Card className="border-2 border-amber-100 bg-amber-50 p-4">
        <h3 className="text-lg font-semibold text-slate-900">Overstock Items ({overstockItems.length})</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Item Name</th>
                <th className="px-2 py-2">Current Stock</th>
                <th className="px-2 py-2">Maximum Limit</th>
                <th className="px-2 py-2">Excess Quantity</th>
                <th className="px-2 py-2">Value Locked</th>
                <th className="px-2 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {overstockItems.map((item) => (
                <tr key={item.name} className="text-slate-800">
                  <td className="px-2 py-2 font-semibold">{item.name}</td>
                  <td className="px-2 py-2 text-amber-600">{item.current}</td>
                  <td className="px-2 py-2">{item.max}</td>
                  <td className="px-2 py-2">{item.excess}</td>
                  <td className="px-2 py-2">{item.value}</td>
                  <td className="px-2 py-2">
                    <button className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">Redistribute</button>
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
