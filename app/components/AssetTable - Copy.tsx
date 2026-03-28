"use client";

import { useEffect, useMemo, useState } from "react";
import StatusPill from "./StatusPill";
import { Asset } from "@/lib/types";

const selectClass = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm";

export default function AssetTable() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ district: "", category: "", status: "", criticality: "" });

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
        const res = await fetch(`${base}/api/assets?pageSize=500`, {
          headers: {
            "Authorization": `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const json = await res.json();
        setAssets(json.data || []);
      } catch (err) {
        console.error("Failed to load assets", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssets();
  }, []);

  const districts = useMemo(() => Array.from(new Set(assets.map((a) => a.district))).sort(), [assets]);
  const categories = useMemo(() => Array.from(new Set(assets.map((a) => a.category))).sort(), [assets]);
  const statuses = useMemo(() => Array.from(new Set(assets.map((a) => a.status))).sort(), [assets]);
  const criticalities = useMemo(() => Array.from(new Set(assets.map((a) => a.criticality))).sort(), [assets]);

  const filtered = assets.filter((asset) => {
    const matchesSearch = search
      ? asset.asset_name.toLowerCase().includes(search.toLowerCase()) ||
      asset.location_name.toLowerCase().includes(search.toLowerCase()) ||
      asset.district.toLowerCase().includes(search.toLowerCase())
      : true;
    const matchesDistrict = filters.district ? asset.district === filters.district : true;
    const matchesCategory = filters.category ? asset.category === filters.category : true;
    const matchesStatus = filters.status ? asset.status === filters.status : true;
    const matchesCriticality = filters.criticality ? asset.criticality === filters.criticality : true;
    return matchesSearch && matchesDistrict && matchesCategory && matchesStatus && matchesCriticality;
  });

  return (
    <div className="card p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <input
          type="text"
          placeholder="Search assets, location or district"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-80"
        />
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Filters
        </button>
      </div>
      {showFilters && (
        <div className="mt-2 flex flex-wrap gap-2">
          <select
            className={selectClass}
            value={filters.district}
            onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value }))}
          >
            <option value="">District</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select
            className={selectClass}
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
          >
            <option value="">Category</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            className={selectClass}
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="">Status</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className={selectClass}
            value={filters.criticality}
            onChange={(e) => setFilters((f) => ({ ...f, criticality: e.target.value }))}
          >
            <option value="">Criticality</option>
            {criticalities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="pb-2">Asset</th>
              <th className="pb-2">Category</th>
              <th className="pb-2">District</th>
              <th className="pb-2">Location</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Criticality</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-500">
                  Loading assets...
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-500">
                  No assets match the selected filters.
                </td>
              </tr>
            )}
            {!loading &&
              filtered.map((asset) => (
                <tr key={asset.asset_id} className="text-slate-800">
                  <td className="py-2 font-semibold">{asset.asset_name}</td>
                  <td className="py-2 text-slate-600">{asset.category}</td>
                  <td className="py-2 text-slate-600">{asset.district}</td>
                  <td className="py-2 text-slate-600">
                    {asset.location_type} {asset.location_name}
                  </td>
                  <td className="py-2">
                    <StatusPill status={asset.status} />
                  </td>
                  <td className="py-2">{asset.criticality}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
