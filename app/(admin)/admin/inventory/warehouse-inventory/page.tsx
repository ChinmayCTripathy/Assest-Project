import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { warehouseInventory } from "@/lib/mockData/inventory";

export default function WarehouseInventoryPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Inventory" subtitle="Complete inventory listing with details" backHref="/admin/inventory/stock-dashboard" />
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <input className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Search inventory..." />
          <div className="flex gap-2">
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Filters</button>
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Export</button>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Item Name</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Quantity</th>
                <th className="px-2 py-2">Unit</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2">Value</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {warehouseInventory.map((row) => (
                <tr key={row.name} className="text-slate-800">
                  <td className="px-2 py-2">{row.name}</td>
                  <td className="px-2 py-2 text-slate-600">{row.category}</td>
                  <td className="px-2 py-2">{row.quantity}</td>
                  <td className="px-2 py-2 text-slate-600">{row.unit}</td>
                  <td className="px-2 py-2 text-slate-600">{row.location}</td>
                  <td className="px-2 py-2 text-slate-900">{row.value}</td>
                  <td className="px-2 py-2">
                    <Badge label={row.status.toLowerCase()} tone={row.status === "Low Stock" ? "high" : "low"} />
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
