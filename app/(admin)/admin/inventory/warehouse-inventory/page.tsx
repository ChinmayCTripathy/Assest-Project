"use client";

import { useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { warehouseInventory } from "@/lib/mockData/inventory";

export default function WarehouseInventoryPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const categories = useMemo(() => Array.from(new Set(warehouseInventory.map((item) => item.category))).sort(), []);
  const statuses = useMemo(() => Array.from(new Set(warehouseInventory.map((item) => item.status))).sort(), []);

  const filtered = useMemo(() => {
    return warehouseInventory.filter((row) => {
      const term = search.toLowerCase();
      const matchesSearch = term
        ? [
            row.name,
            row.category,
            row.quantity,
            row.unit,
            row.location,
            row.value,
            row.status,
          ]
            .map((field) => String(field).toLowerCase())
            .some((field) => field.includes(term))
        : true;
      const matchesCategory = category ? row.category === category : true;
      const matchesStatus = status ? row.status === status : true;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [search, category, status]);

  const exportCsv = () => {
    const header = ["Item Name", "Category", "Quantity", "Unit", "Location", "Value", "Status"];
    const rows = filtered.map((row) => [row.name, row.category, row.quantity, row.unit, row.location, row.value, row.status]);
    const csv = [header, ...rows].map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "warehouse_inventory.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Inventory" subtitle="Complete inventory listing with details" backHref="/admin/inventory/stock-dashboard" />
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
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-4 text-center text-slate-500">
                    No items match your filters.
                  </td>
                </tr>
              )}
              {filtered.map((row) => (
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
