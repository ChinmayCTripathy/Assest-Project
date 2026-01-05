"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { DateInput } from "@/app/components/DateInput";
import { Info } from "lucide-react";

type ReceiptBatch = { batchNumber?: string; quantity?: number; expiryDate?: string };

type ReceiptItem = {
  name: string;
  category: string;
  unit?: string;
  location?: string;
  quantity: number;
  value: number;
  batches?: ReceiptBatch[];
};

type ReceiptUser = {
  email?: string;
  role?: string;
  level?: string;
};

type Receipt = {
  id: string;
  type: "stock-in" | "stock-out";
  createdAt: string;
  user?: ReceiptUser;
  status?: string;
  items: ReceiptItem[];
  meta?: Record<string, any>;
};

const formatValue = (val: number) => {
  const num = Number(val) || 0;
  if (num === 0) return "₹0";
  const crore = 10000000;
  const lakh = 100000;
  if (num >= crore) return `₹${(num / crore).toFixed(1)} Cr`;
  if (num >= lakh) return `₹${(num / lakh).toFixed(1)} L`;
  return `₹${num.toLocaleString("en-IN")}`;
};

const formatReceiptType = (value: string) => (value === "stock-out" ? "Stock-Out" : "Stock-In");

const formatTimestamp = (value: string) => {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value || "—";
  return new Date(parsed).toLocaleString("en-GB", { timeZone: "Asia/Kolkata" });
};

const getReceiptTotals = (receipt: Receipt) => {
  const totalQty = receipt.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalValue = receipt.items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const units = Array.from(new Set(receipt.items.map((item) => String(item.unit || "").trim()).filter(Boolean)));
  return { totalQty, totalValue, units };
};

export default function InventoryReceiptsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Receipt | null>(null);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetch(`${base}/inventory/categories`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) setCategories(data);
      } catch {
        // ignore category load failures
      }
    };
    loadCategories();
  }, [base]);

  useEffect(() => {
    const loadReceipts = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (typeFilter) params.set("type", typeFilter);
        if (categoryFilter) params.set("category", categoryFilter);
        if (fromDate) params.set("startDate", fromDate);
        if (toDate) params.set("endDate", toDate);
        const qs = params.toString();
        const res = await fetch(`${base}/inventory/receipts${qs ? `?${qs}` : ""}`,
          { headers: { "ngrok-skip-browser-warning": "true" } }
        );
        if (!res.ok) throw new Error("Failed to load receipts");
        const data = await res.json();
        setReceipts(Array.isArray(data) ? data : []);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to load receipts");
      } finally {
        setLoading(false);
      }
    };
    loadReceipts();
  }, [base, typeFilter, categoryFilter, fromDate, toDate]);

  const sortedReceipts = useMemo(() => {
    return [...receipts].sort((a, b) => {
      const aMs = Date.parse(a.createdAt || "") || 0;
      const bMs = Date.parse(b.createdAt || "") || 0;
      return bMs - aMs;
    });
  }, [receipts]);

  return (
    <div className="space-y-4">
      <PageHeader title="Inventory Receipts" subtitle="Stock-in receipts and stock-out issue requests" backHref="/admin/inventory/stock-dashboard" />

      <Card className="space-y-3 p-4">
        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Types</option>
            <option value="stock-in">Stock-In</option>
            <option value="stock-out">Stock-Out</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Receipts ({sortedReceipts.length})</h3>
          {error && <p className="text-sm text-rose-600">{error}</p>}
        </div>
        {loading ? (
          <p className="mt-3 text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-2">Type</th>
                  <th className="px-2 py-2">Receipt ID</th>
                  <th className="px-2 py-2">Created At</th>
                  <th className="px-2 py-2">Items</th>
                  <th className="px-2 py-2">Total Qty</th>
                  <th className="px-2 py-2">Total Value</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2 text-center">Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedReceipts.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-2 py-4 text-center text-slate-500">
                      No receipts match your filters.
                    </td>
                  </tr>
                )}
                {sortedReceipts.map((receipt) => {
                  const totals = getReceiptTotals(receipt);
                  return (
                    <tr key={receipt.id} className="text-slate-800">
                      <td className="px-2 py-2">{formatReceiptType(receipt.type)}</td>
                      <td className="px-2 py-2 text-slate-600">{receipt.id}</td>
                      <td className="px-2 py-2">{formatTimestamp(receipt.createdAt)}</td>
                      <td className="px-2 py-2">{receipt.items.length}</td>
                      <td className="px-2 py-2">{totals.totalQty}</td>
                      <td className="px-2 py-2">{formatValue(totals.totalValue)}</td>
                      <td className="px-2 py-2 text-slate-600">{receipt.status || "—"}</td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => setSelected(receipt)}
                          className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                          aria-label="View receipt details"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

{selected && (
  // Backdrop - clicking here closes the modal
  <div
    className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4 overflow-y-auto"
    onClick={() => setSelected(null)}
  >
    // Modal content wrapper - prevents closing when clicking inside
    <div
      className="w-full max-w-3xl my-8"  // my-8 gives breathing room when scrolling
      onClick={(e: React.MouseEvent) => e.stopPropagation()}
    >
      <div className="rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">Receipt Details</p>
            <p className="text-lg font-semibold text-slate-900">{selected.id}</p>
          </div>
          <button
            onClick={() => setSelected(null)}
            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="mt-3 space-y-2 text-sm text-slate-700">
          <p>
            <span className="font-semibold">Type:</span> {formatReceiptType(selected.type)}
          </p>
          <p>
            <span className="font-semibold">Created At:</span> {formatTimestamp(selected.createdAt)}
          </p>
          <p>
            <span className="font-semibold">Created By:</span> {selected.user?.role || "—"} {selected.user?.level ? `(${selected.user.level})` : ""}
          </p>
          {selected.status && (
            <p>
              <span className="font-semibold">Status:</span> {selected.status}
            </p>
          )}

          <div className="rounded-lg bg-slate-50 p-3">
            {selected.items.map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="mt-3 rounded-lg border border-slate-100 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs font-semibold uppercase text-slate-500">{item.category}</p>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Qty: {item.quantity} | Value: {formatValue(item.value)} | Unit: {item.unit || "—"}
                </p>
                {item.batches && item.batches.length > 0 ? (
                  <div className="mt-2 overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-slate-50">
                        <tr className="text-left text-slate-600 font-medium">
                          <th className="px-2 py-1">Batch Number</th>
                          <th className="px-2 py-1">Quantity</th>
                          <th className="px-2 py-1">Expiry Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {item.batches.map((batch, batchIdx) => (
                          <tr key={`${batch.batchNumber}-${batchIdx}`} className="text-slate-700">
                            <td className="px-2 py-1">{batch.batchNumber || "N/A"}</td>
                            <td className="px-2 py-1">{batch.quantity ?? 0}</td>
                            <td className="px-2 py-1">{batch.expiryDate || "N/A"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">No batch details available.</p>
                )}
              </div>
            ))}
          </div>

          {(() => {
            const totals = getReceiptTotals(selected);
            return (
              <div className="grid gap-2 rounded-lg border border-slate-100 bg-white p-3 md:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Total Quantity</p>
                  <p className="text-sm font-semibold text-slate-800">{totals.totalQty}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Total Value</p>
                  <p className="text-sm font-semibold text-slate-800">{formatValue(totals.totalValue)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Units</p>
                  <p className="text-sm font-semibold text-slate-800">{totals.units.join(", ") || "—"}</p>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  </div>
)}
    </div>
  );
}
