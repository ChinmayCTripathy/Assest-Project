"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockInDefaultItem, stockInGuidelines } from "@/lib/mockData/inventory";
import { DateInput } from "@/app/components/DateInput";

export default function StockInPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [items, setItems] = useState([{ ...stockInDefaultItem }]);
  const [receipt, setReceipt] = useState({
    receiptDate: "",
    vendorName: "",
    vendorContact: "",
    invoiceNumber: "",
    warehouseLocation: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const addItem = () => setItems((prev) => [...prev, { ...stockInDefaultItem }]);

  const submit = async () => {
    setMessage(null);
    if (!receipt.vendorName || !receipt.vendorContact) {
      setMessage("Vendor Name and Vendor Contact are required.");
      return;
    }
    setSaving(true);
    try {
      await fetch(`${base}/inventory/stock-in`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify({
          ...receipt,
          items: items.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            unit: i.unit,
            batchNumber: (i as any).batch || (i as any).batchNumber,
            expiryDate: (i as any).expiry || (i as any).expiryDate,
            minRequired: (i as any).minRequired,
            reorderPoint: (i as any).reorderPoint,
            value: (i as any).value,
          })),
        }),
      });
      setMessage("Stock in recorded successfully.");
      setItems([{ ...stockInDefaultItem }]);
    } catch (err) {
      setMessage("Failed to record stock in");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Stock In" subtitle="Record incoming inventory" backHref="/admin/inventory/stock-dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Move Item / Item Details</h3>
          <div className="mt-3 space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-700">Item {idx + 1}</p>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Item Name *"
                    value={item.name}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        next[idx].name = e.target.value;
                        return next;
                      })
                    }
                  />
                  <div className="flex gap-2">
                    <input
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Quantity *"
                      type="number"
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx].quantity = Number(e.target.value);
                          return next;
                        })
                      }
                    />
                    <input
                      className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Unit"
                      value={item.unit}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx].unit = e.target.value;
                          return next;
                        })
                      }
                    />
                  </div>
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Batch Number"
                    value={(item as any).batch || (item as any).batchNumber || ""}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        (next[idx] as any).batch = e.target.value;
                        return next;
                      })
                    }
                  />
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Expiry Date"
                    value={(item as any).expiry || (item as any).expiryDate || ""}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        (next[idx] as any).expiry = e.target.value;
                        return next;
                      })
                    }
                  />
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Minimum Required Qty"
                    type="number"
                    value={(item as any).minRequired ?? ""}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        (next[idx] as any).minRequired = Number(e.target.value);
                        return next;
                      })
                    }
                  />
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Reorder Point"
                    type="number"
                    value={(item as any).reorderPoint ?? ""}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        (next[idx] as any).reorderPoint = Number(e.target.value);
                        return next;
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Add Item</h4>
            <button onClick={addItem} className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">
              + Add Item
            </button>
          </div>

          <h3 className="mt-6 text-lg font-semibold text-slate-900">Receipt Information</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              { label: "Receipt Date *", key: "receiptDate", placeholder: "mm/dd/yyyy" },
              { label: "Vendor Name *", key: "vendorName", placeholder: "Enter" },
              { label: "Vendor Contact *", key: "vendorContact", placeholder: "Enter" },
              { label: "Invoice Number", key: "invoiceNumber", placeholder: "Enter" },
              { label: "Warehouse Location *", key: "warehouseLocation", placeholder: "Enter" },
            ].map((field) => (
              <div key={field.key}>
                <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                {field.key === "receiptDate" ? (
                  <div className="mt-1">
                    <DateInput
                      placeholder={field.placeholder}
                      value={(receipt as any)[field.key]}
                      onChange={(e) => setReceipt((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  </div>
                ) : (
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder={field.placeholder}
                    value={(receipt as any)[field.key]}
                    onChange={(e) => setReceipt((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Form Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                onClick={submit}
                disabled={saving}
                className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Record Stock In"}
              </button>
              <button className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
              {message && <p className="text-xs text-slate-600">{message}</p>}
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
