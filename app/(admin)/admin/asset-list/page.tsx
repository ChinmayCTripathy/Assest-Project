"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Eye, Filter, Pencil, QrCode, Trash2, Upload } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";

type SimpleAsset = {
  id: string;
  name: string;
  type: string;
  category: string;
  location: string;
  status: string;
  value: string;
  level?: "state" | "district" | "block";
  district?: string;
  block?: string;
};

export default function AssetListPage() {
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [userLevel, setUserLevel] = useState<"state" | "district" | "block">("state");
  const [userDistrict, setUserDistrict] = useState("");
  const [userBlock, setUserBlock] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [forwardingId, setForwardingId] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    // drop trailing slashes only
    return raw.replace(/\/+$/g, "");
  };

  const backendBase = normalizeBase();

  const districts = ["Khordha", "Cuttack", "Sambalpur"];
  const blocksByDistrict: Record<string, string[]> = {
    Khordha: ["Block A", "Block B", "Block C"],
    Cuttack: ["Block X", "Block Y"],
    Sambalpur: ["Block 1", "Block 2"],
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const level = (sessionStorage.getItem("userLevel") as any) || "state";
    setUserLevel(level);
    setUserDistrict(sessionStorage.getItem("userDistrict") || "");
    setUserBlock(sessionStorage.getItem("userBlock") || "");
    setUserEmail(sessionStorage.getItem("userEmail") || "");
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setActionMessage(null);
        const url = new URL(`${backendBase}/assets/admin-list`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        if (levelFilter) url.searchParams.set("level", levelFilter);
        if (statusFilter) url.searchParams.set("status", statusFilter);
        const res = await fetch(url.toString(), {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(userEmail ? { "x-user-email": userEmail } : {}),
            ...(userLevel ? { "x-user-level": userLevel } : {}),
            ...(userDistrict ? { "x-user-district": userDistrict } : {}),
            ...(userBlock ? { "x-user-block": userBlock } : {}),
          },
        });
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
  }, [backendBase, search, refreshKey, userEmail, userLevel, userDistrict, userBlock]);

  const startForward = (asset: SimpleAsset) => {
    if (userLevel === "block") return;
    setForwardingId(asset.id);
    setSelectedDistrict(asset.district || userDistrict || districts[0]);
    const blocks = blocksByDistrict[asset.district || userDistrict || districts[0]] || [];
    setSelectedBlock(asset.block || blocks[0] || "");
  };

  const confirmForward = async (assetId: string) => {
    if (!backendBase) return;
    try {
      const payload: any = {};
      if (userLevel !== "block") {
        payload.district = selectedDistrict || userDistrict;
        payload.block = selectedBlock || userBlock;
      }
      const res = await fetch(`${backendBase}/assets/${encodeURIComponent(assetId)}/forward`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(userLevel ? { "x-user-level": userLevel } : {}),
          ...(userDistrict ? { "x-user-district": userDistrict } : {}),
          ...(userBlock ? { "x-user-block": userBlock } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Forwarding failed");
      }
      setActionMessage("Asset forwarded and history updated");
      setForwardingId(null);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setError(err.message || "Forwarding failed");
    }
  };

  const exportCsv = async () => {
    const headers = ["Name", "Type", "Category", "Location", "Level", "Status", "Value"];
    const rows = assets.map((a) => [a.name, a.type, a.category, a.location, a.level || "", a.status, a.value]);
    try {
      const res = await fetch(`${backendBase}/export/csv`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify({ page: "asset-list", headers, rows }),
      });
      if (!res.ok) throw new Error("Export failed");
      setActionMessage("Export saved to backend data folder");
    } catch (err: any) {
      setError(err.message || "Export failed");
    }
  };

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
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Export
            </button>
          </div>
          {showFilters && (
            <div className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-2 lg:grid-cols-3">
              <select
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
              >
                <option value="">All Levels</option>
                <option value="state">State</option>
                <option value="district">District</option>
                <option value="block">Block</option>
              </select>
              <select
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          )}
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
        {actionMessage && <p className="mt-2 text-xs text-emerald-600">{actionMessage}</p>}
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2">Level</th>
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
                    <td className="px-2 py-2 text-slate-600">
                      <div className="flex flex-col text-xs">
                        <span className="font-semibold capitalize">{asset.level || "state"}</span>
                        {asset.district && <span>District: {asset.district}</span>}
                        {asset.block && <span>Block: {asset.block}</span>}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <Badge label={asset.status.toLowerCase()} tone={asset.status === "Maintenance" ? "high" : "low"} />
                    </td>
                    <td className="px-2 py-2 text-slate-900">{asset.value}</td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-2 whitespace-nowrap text-[#00133c] overflow-x-auto">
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
                        <button
                          aria-label="Forward"
                          disabled={userLevel === "block"}
                          onClick={() => startForward(asset)}
                          className={`rounded-md px-2 py-1 text-xs font-semibold ${
                            userLevel === "block"
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                              : "bg-[#00133c]/10 text-[#00133c] hover:bg-[#00133c]/20"
                          }`}
                          title={userLevel === "block" ? "Forwarding not allowed at block level" : "Forward asset"}
                        >
                          Forward to
                        </button>
                        {forwardingId === asset.id && userLevel !== "block" && (
                          <div className="flex items-center gap-2 text-xs whitespace-nowrap">
                            {userLevel === "state" && (
                              <select
                                className="rounded border border-slate-200 px-2 py-1"
                                value={selectedDistrict}
                                onChange={(e) => {
                                  setSelectedDistrict(e.target.value);
                                  const first = (blocksByDistrict[e.target.value] || [])[0] || "";
                                  setSelectedBlock(first);
                                }}
                              >
                                {districts.map((d) => (
                                  <option key={d}>{d}</option>
                                ))}
                              </select>
                            )}
                            <select
                              className="rounded border border-slate-200 px-2 py-1"
                              value={selectedBlock}
                              onChange={(e) => setSelectedBlock(e.target.value)}
                            >
                              {(blocksByDistrict[selectedDistrict || userDistrict || districts[0]] || []).map((b) => (
                                <option key={b}>{b}</option>
                              ))}
                            </select>
                            <button
                              onClick={() => confirmForward(asset.id)}
                              className="rounded bg-[#00133c] px-2 py-1 text-white"
                            >
                              Send
                            </button>
                            <button className="text-xs text-slate-500" onClick={() => setForwardingId(null)}>
                              Cancel
                            </button>
                          </div>
                        )}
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
