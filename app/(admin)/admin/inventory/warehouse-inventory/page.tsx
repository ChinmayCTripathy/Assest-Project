"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

type WarehouseRow = { name: string; category: string; quantity: number; unit: string; location: string; value: string; status: string };
const thresholdClasses: Record<string, string> = {
  overstock: "bg-amber-50 border border-amber-100 text-amber-700",
  low: "bg-rose-50 border border-rose-100 text-rose-700",
  inStock: "bg-emerald-50 border border-emerald-100 text-emerald-700",
};
const badgeBase = "inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold";

export default function WarehouseInventoryPage() {
  const [items, setItems] = useState<WarehouseRow[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const formatValue = (val: any) => {
    const num = Number(val) || 0;
    if (num === 0) return "₹0";
    const crore = 10000000;
    const lakh = 100000;
    if (num >= crore) return `₹${(num / crore).toFixed(1)} Cr`;
    if (num >= lakh) return `₹${(num / lakh).toFixed(1)} L`;
    return `₹${num.toLocaleString("en-IN")}`;
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const url = new URL(`${base}/inventory/warehouse`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        const res = await fetch(url.toString(), {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!res.ok) throw new Error("Failed to load inventory");
        const data = await res.json();
        setItems(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load inventory");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base, search]);

  const categories = useMemo(() => Array.from(new Set(items.map((item) => item.category))).sort(), [items]);
  const statuses = useMemo(() => Array.from(new Set(items.map((item) => item.status))).sort(), [items]);

  const filtered = useMemo(() => {
    return items.filter((row) => {
      const term = search.toLowerCase();
      const matchesSearch = term
        ? [row.name, row.category, row.quantity, row.unit, row.location, row.value, row.status]
            .map((field) => String(field).toLowerCase())
            .some((field) => field.includes(term))
        : true;
      const matchesCategory = category ? row.category === category : true;
      const matchesStatus = status ? row.status === status : true;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [search, category, status, items]);

  const exportCsv = async () => {
    const headers = ["Item Name", "Category", "Quantity", "Unit", "Location", "Value", "Status"];
    const rows = filtered.map((row) => [row.name, row.category, row.quantity, row.unit, row.location, row.value, row.status]);
    try {
      const res = await fetch(`${base}/export/csv`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
        body: JSON.stringify({ page: "warehouse-inventory", headers, rows }),
      });
      if (!res.ok) throw new Error("Export failed");
      alert("CSV saved to backend data folder");
    } catch (err: any) {
      alert(err.message || "Export failed");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Inventory" subtitle="Complete inventory listing with details" backHref="/admin/inventory/stock-dashboard" />
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/inventory/stock-in" className={`${badgeBase} bg-emerald-600 text-white cta-button`}>
          <ArrowUpRight className="h-4 w-4" /> Stock In
        </Link>
        <Link href="/admin/inventory/stock-out" className={`${badgeBase} bg-blue-600 text-white cta-button`}>
          <ArrowDownRight className="h-4 w-4" /> Stock Out
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Card className={`p-4 ${thresholdClasses.overstock}`}>
          <p className="text-sm font-semibold">Overstock</p>
          <p className="mt-2 text-sm font-semibold">Qty &gt; Max Limit</p>
        </Card>
        <Card className={`p-4 ${thresholdClasses.low}`}>
          <p className="text-sm font-semibold">Low Stock</p>
          <p className="mt-2 text-sm font-semibold">Qty &le; Minimum Required</p>
        </Card>
        <Card className={`p-4 ${thresholdClasses.inStock}`}>
          <p className="text-sm font-semibold">In Stock</p>
          <p className="mt-2 text-sm font-semibold">Min Required &lt; Qty &le; Max Limit</p>
        </Card>
      </div>
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex w-full flex-col gap-2 md:flex-row md:items-center">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-64"
              placeholder="Search by item, category, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 md:pl-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Status</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={exportCsv}
            className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 md:self-auto"
          >
            Export CSV
          </button>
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
                filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-4 text-center text-slate-500">
                      No items match your filters.
                    </td>
                  </tr>
                )}
              {!loading &&
                !error &&
                filtered.map((row) => (
                  <tr key={row.name} className="text-slate-800">
                    <td className="px-2 py-2">{row.name}</td>
                    <td className="px-2 py-2 text-slate-600">{row.category}</td>
                    <td className="px-2 py-2">{row.quantity}</td>
                    <td className="px-2 py-2 text-slate-600">{row.unit}</td>
                    <td className="px-2 py-2 text-slate-600">{row.location}</td>
                    <td className="px-2 py-2 text-slate-900">{formatValue(row.value)}</td>
                    <td className="px-2 py-2">
                      <Badge label={row.status.toLowerCase()} tone={row.status === "critical" ? "high" : row.status === "low" ? "medium" : "low"} />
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
