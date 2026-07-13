"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Shield, LayoutGrid, Eye } from "lucide-react";
import AssetDetailModal from "@/app/components/AssetDetailModal";

type Allocation = {
  id: string;
  type: string;
  assigneeName: string;
  assigneeId?: string;
  quantity: number;
  allocatedDate: string;
  notes?: string;
};

type AssetWithAllocation = {
  id: string;
  name: string;
  category: string;
  type: string;
  status: string;
  allocations?: Allocation[];
};

type GroupedDept = {
  name: string;
  items: {
    assetName: string;
    assetId: string;
    quantity: number;
    allocatedDate: string;
    notes?: string;
  }[];
};

export default function DepartmentWiseAllocationPage() {
  const [assets, setAssets] = useState<AssetWithAllocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/assets/admin-list`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load allocations");
        const data = await res.json();
        setAssets(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssets();
  }, [backendBase]);

  const deptsMap: Record<string, GroupedDept> = {};

  assets.forEach((asset) => {
    const allocs = asset.allocations || [];
    allocs.forEach((alloc) => {
      if (alloc.type !== "department") return;
      const key = alloc.assigneeName.toLowerCase().trim();
      if (!deptsMap[key]) {
        deptsMap[key] = {
          name: alloc.assigneeName,
          items: [],
        };
      }
      deptsMap[key].items.push({
        assetName: asset.name,
        assetId: asset.id,
        quantity: alloc.quantity,
        allocatedDate: alloc.allocatedDate,
        notes: alloc.notes,
      });
    });
  });

  const deptsList = Object.values(deptsMap).filter((dept) =>
    dept.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Department-wise Allocation"
        subtitle="Track resource utilization and asset distribution across organizational departments"
      />

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <input
          type="text"
          placeholder="Search by department name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
        </div>
      ) : deptsList.length === 0 ? (
        <Card className="p-12 text-center text-slate-400">
          No department allocations found.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {deptsList.map((dept, i) => (
            <Card key={i} className="p-5 border border-slate-200 hover:shadow-md transition">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-md font-bold text-slate-800">{dept.name}</h4>
                  <p className="text-xs text-slate-400">Department Scope</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Active Department Assets ({dept.items.length})
                </p>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                  {dept.items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between items-start gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-semibold text-slate-800">{item.assetName}</div>
                          <button
                            onClick={() => setSelectedAssetId(item.assetId)}
                            className="p-1 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-slate-100 transition shrink-0"
                            title="View Asset Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-slate-400 font-mono">ID: {item.assetId}</div>
                        {item.notes && <p className="text-[11px] text-slate-500 italic mt-0.5">Remarks: {item.notes}</p>}
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-flex rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800">
                          Qty: {item.quantity}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {item.allocatedDate}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {selectedAssetId && (
        <AssetDetailModal
          assetId={selectedAssetId}
          onClose={() => setSelectedAssetId(null)}
        />
      )}
    </div>
  );
}
