"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockInDefaultItem, stockInGuidelines } from "@/lib/mockData/inventory";

export default function StockInPage() {
  const [items, setItems] = useState([stockInDefaultItem]);

  const addItem = () => setItems((prev) => [...prev, { ...stockInDefaultItem }]);

  return (
    <div className="space-y-4">
      <PageHeader title="Stock In" subtitle="Record incoming inventory" backHref="/admin/inventory/stock-dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Receipt Information</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              "Receipt Date *",
              "Supplier *",
              "Invoice Number",
              "Warehouse Location *",
            ].map((label) => (
              <div key={label}>
                <label className="text-sm font-semibold text-slate-800">{label}</label>
                <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder={label.includes("Date") ? "mm/dd/yyyy" : "Enter"} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Items</h4>
            <button onClick={addItem} className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">
              + Add Item
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-700">Item {idx + 1}</p>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Item Name *" />
                  <div className="flex gap-2">
                    <input className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Quantity *" />
                    <input className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Unit" />
                  </div>
                  <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Batch Number" />
                  <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Expiry Date" />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Form Actions</h3>
            <div className="mt-3 space-y-2">
              <button className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Record Stock In</button>
              <button className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
            </div>
          </Card>
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Guidelines</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {stockInGuidelines.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
