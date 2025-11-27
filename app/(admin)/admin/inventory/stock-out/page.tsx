"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockOutDefaultItem, stockOutGuidelines } from "@/lib/mockData/inventory";

export default function StockOutPage() {
  const [items, setItems] = useState([{ ...stockOutDefaultItem }]);
  const [errorIdx, setErrorIdx] = useState<number | null>(null);

  const addItem = () => setItems((prev) => [...prev, { ...stockOutDefaultItem }]);

  const validate = () => {
    const invalid = items.findIndex((i) => i.quantity > i.available);
    setErrorIdx(invalid >= 0 ? invalid : null);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Stock Out" subtitle="Record outgoing inventory" backHref="/admin/inventory/stock-dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Issue Information</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              "Issue Date *",
              "Issued To (Department) *",
              "Requested By *",
              "Request Number",
            ].map((label) => (
              <div key={label}>
                <label className="text-sm font-semibold text-slate-800">{label}</label>
                <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder={label.includes("Date") ? "mm/dd/yyyy" : ""} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Items to Issue</h4>
            <button onClick={addItem} className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">
              + Add Item
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className={`rounded-xl border ${errorIdx === idx ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-slate-50"} p-3`}>
                <p className="text-sm font-semibold text-slate-700">Item {idx + 1}</p>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Item Name *" />
                  <div className="flex gap-2">
                    <div className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-slate-100">Available: {item.available}</div>
                    <input
                      className={`w-28 rounded-lg border px-3 py-2 text-sm ${errorIdx === idx ? "border-rose-400" : "border-slate-200"}`}
                      placeholder="Issue Qty *"
                      type="number"
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx].quantity = Number(e.target.value);
                          return next;
                        })
                      }
                    />
                  </div>
                  <input className="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Batch Number" />
                  <textarea className="rounded-lg border border-slate-200 px-3 py-2 text-sm" rows={2} placeholder="Remarks" />
                </div>
                {errorIdx === idx && <p className="mt-2 text-xs text-rose-600">Issue quantity cannot exceed available quantity.</p>}
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Form Actions</h3>
            <div className="mt-3 space-y-2">
              <button onClick={validate} className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Record Stock Out</button>
              <button className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
            </div>
          </Card>
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Guidelines</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {stockOutGuidelines.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
