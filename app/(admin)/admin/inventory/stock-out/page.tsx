"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockOutDefaultItem, stockOutGuidelines } from "@/lib/mockData/inventory";
import { DateInput } from "@/app/components/DateInput";


export default function StockOutPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [items, setItems] = useState([{ ...stockOutDefaultItem }]);
  const [errorIdx, setErrorIdx] = useState<number | null>(null);
  const generateRequestNumber = () => `REQ-${Date.now()}`;
  const [issueInfo, setIssueInfo] = useState({ issueDate: "", issuedTo: "", requestedBy: "", requestNumber: generateRequestNumber() });
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const addItem = () => setItems((prev) => [...prev, { ...stockOutDefaultItem }]);
  const normalizeNumberInput = (value: string) => value.replace(/[^\d]/g, "");

  const fetchDetails = async (name: string, idx: number) => {
    if (!name) return;
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/inventory/item?name=${encodeURIComponent(name)}`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => {
          const next = [...prev];
          next[idx].available = data.quantity ?? next[idx].available;
          next[idx].unit = data.unit || next[idx].unit;
          return next;
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const validate = async () => {
    setFormError(null);
    setMessage(null);
    const missingInfo = !issueInfo.issueDate || !issueInfo.issuedTo || !issueInfo.requestedBy;
    if (missingInfo) {
      setFormError("Issue Date, Issued To, and Requested By are required.");
      return;
    }
    const invalidQtyIdx = items.findIndex((i) => {
      const qty = Number(i.quantity);
      if (!String(i.name || "").trim()) return true;
      if (!Number.isFinite(qty) || qty <= 0) return true;
      return qty > i.available;
    });
    if (invalidQtyIdx >= 0) {
      setErrorIdx(invalidQtyIdx);
      setFormError(`Please check Item ${invalidQtyIdx + 1} details and quantities.`);
      return;
    }
    setErrorIdx(null);
    setSaving(true);
    try {
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
      const userRole = sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "";
      const userLevel = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel") || "";
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      await fetch(`${base}/inventory/stock-out`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(userRole ? { "x-user-role": userRole } : {}),
          ...(userLevel ? { "x-user-level": userLevel } : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...issueInfo,
          items: items.map((i) => ({
            ...i,
            quantity: Number(i.quantity),
          })),
        }),
      });
      setMessage("Stock out recorded successfully.");
      setItems([{ ...stockOutDefaultItem }]);
      setIssueInfo({ issueDate: "", issuedTo: "", requestedBy: "", requestNumber: generateRequestNumber() });
    } catch (err) {
      setMessage("Failed to record stock out");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Stock Out" subtitle="Record outgoing inventory" backHref="/admin/inventory/stock-dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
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
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Item Name *"
                    value={item.name}
                    onBlur={() => fetchDetails(item.name, idx)}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        next[idx].name = e.target.value;
                        return next;
                      })
                    }
                  />
                  <div className="flex gap-2">
                    <div className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-slate-100">Available: {item.available}</div>
                    <input
                      className={`w-28 rounded-lg border px-3 py-2 text-sm ${errorIdx === idx ? "border-rose-400" : "border-slate-200"}`}
                      placeholder="Issue Qty *"
                      inputMode="numeric"
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx].quantity = normalizeNumberInput(e.target.value);
                          return next;
                        })
                      }
                    />
                  </div>
                  <input
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder="Batch Number"
                    value={(item as any).batchNumber || ""}
                    onChange={(e) =>
                      setItems((prev) => {
                        const next = [...prev];
                        (next[idx] as any).batchNumber = e.target.value;
                        return next;
                      })
                    }
                  />
                  <textarea className="rounded-lg border border-slate-200 px-3 py-2 text-sm" rows={2} placeholder="Remarks" />
                </div>
                {errorIdx === idx && <p className="mt-2 text-xs text-rose-600">Issue quantity cannot exceed available quantity.</p>}
              </div>
            ))}
          </div>
          <h3 className="mt-6 text-lg font-semibold text-slate-900">Issue Information</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              { label: "Issue Date *", key: "issueDate", placeholder: "mm/dd/yyyy" },
              { label: "Issued To (Department) *", key: "issuedTo", placeholder: "" },
              { label: "Requested By *", key: "requestedBy", placeholder: "" },
              { label: "Request Number", key: "requestNumber", placeholder: "" },
            ].map((field) => (
              <div key={field.key}>
                <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                {field.key === "issueDate" ? (
                  <div className="mt-1">
                    <DateInput
                      placeholder={field.placeholder}
                      value={(issueInfo as any)[field.key]}
                      onChange={(e) => setIssueInfo((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  </div>
                ) : (
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    placeholder={field.placeholder}
                    value={(issueInfo as any)[field.key]}
                    readOnly={field.key === "requestNumber"}
                    onChange={(e) => setIssueInfo((prev) => ({ ...prev, [field.key]: e.target.value }))}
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
                onClick={validate}
                disabled={saving}
                className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Record Stock Out"}
              </button>
              <button
                onClick={() => {
                  setItems([{ ...stockOutDefaultItem }]); // reset items
                  setIssueInfo({
                    issueDate: "",
                    issuedTo: "",
                    requestedBy: "",
                    requestNumber: generateRequestNumber(),
                  }); // reset issue info
                  setFormError(null); // clear errors
                  setMessage(null); // clear messages
                  setErrorIdx(null); // clear item error highlighting
                }}
                className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Clear
              </button>
              {formError && <p className="text-xs text-rose-600">{formError}</p>}
              {message && <p className="text-xs text-slate-600">{message}</p>}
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
