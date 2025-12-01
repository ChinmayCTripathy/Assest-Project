"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Eye, Filter, Pencil, QrCode, Trash2, Upload } from "lucide-react";

type SimpleAsset = {
  id: string;
  name: string;
  type: string;
  category: string;
  location: string;
  status: string;
  value: string;
};

export default function AssetListPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const url = new URL(`${base}/api/assets/admin-list`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error("Failed to load assets");
        const data = await res.json();
        setAssets(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load assets");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base, search]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Asset List"
        subtitle="Manage and track all organizational assets"
        actions={
          <Link
            href="/admin/add-asset"
            className="flex items-center gap-2 rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
          >
            <span>+ Add Asset</span>
          </Link>
        }
      />
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="w-full rounded-full border border-slate-200 px-4 py-2 text-sm md:flex-1"
              placeholder="Search assets by name, ID, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <Filter className="h-4 w-4" />
              Filters
            </button>
            <button className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4" />
              Export
            </button>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">All Assets ({assets.length})</p>
            <Link
              href="/admin/scan-asset"
              className="inline-flex items-center gap-2 rounded-lg border border-[#00133c] px-3 py-2 text-sm font-semibold text-[#00133c] hover:bg-[#00133c]/5"
            >
              <QrCode className="h-4 w-4" />
              Scan QR
            </Link>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Value</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-2 py-4 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              )}
              {error && !loading && (
                <tr>
                  <td colSpan={7} className="px-2 py-4 text-center text-rose-600">
                    {error}
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                assets.map((asset) => (
                  <tr key={asset.id} className="text-slate-800">
                    <td className="px-2 py-3 font-semibold">{asset.name}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.type}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.category}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.location}</td>
                    <td className="px-2 py-2">
                      <Badge label={asset.status.toLowerCase()} tone={asset.status === "Maintenance" ? "high" : "low"} />
                    </td>
                  <td className="px-2 py-2 text-slate-900">{asset.value}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2 text-[#00133c]">
                      <button aria-label="View">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button aria-label="Edit">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button aria-label="Delete" className="text-rose-600 hover:text-rose-700">
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/admin/movement-history?assetId=${encodeURIComponent(asset.id)}`}
                        className="rounded-md bg-[#00133c]/10 px-2 py-1 text-xs font-semibold text-[#00133c] hover:bg-[#00133c]/20"
                      >
                        History
                      </Link>
                    </div>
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
