import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { assetList } from "@/lib/mockData/assets";
import { Badge } from "@/app/components/Badge";
import Link from "next/link";

export default function AssetListPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Asset List"
        subtitle="Manage and track all organizational assets"
        actions={
          <Link
            href="/admin/add-asset"
            className="rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
          >
            Add Asset
          </Link>
        }
      />
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="Search assets by name, ID, or location..."
          />
          <div className="flex gap-2">
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Filters</button>
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">Export</button>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Asset ID</th>
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assetList.map((asset) => (
                <tr key={asset.id} className="text-slate-800">
                  <td className="px-2 py-2 font-semibold">{asset.id}</td>
                  <td className="px-2 py-2">{asset.name}</td>
                  <td className="px-2 py-2 text-slate-600">{asset.type}</td>
                  <td className="px-2 py-2 text-slate-600">{asset.category}</td>
                  <td className="px-2 py-2 text-slate-600">{asset.location}</td>
                  <td className="px-2 py-2">
                    <Badge label={asset.status.toLowerCase()} tone={asset.status === "Maintenance" ? "high" : "low"} />
                  </td>
                  <td className="px-2 py-2 text-slate-900">{asset.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
