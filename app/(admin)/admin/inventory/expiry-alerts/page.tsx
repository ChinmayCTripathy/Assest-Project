"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Download } from "lucide-react";

const toneClasses: Record<string, string> = {
  critical: "bg-rose-50 border border-rose-100 text-rose-700",
  high: "bg-amber-50 border border-amber-100 text-amber-700",
  medium: "bg-blue-50 border border-blue-100 text-blue-700",
  low: "bg-emerald-50 border border-emerald-100 text-emerald-700",
};

export default function ExpiryAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [cards, setCards] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/expiry-alerts`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setCards(data.cards || []);
        setItems(data.items || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  return (
    <div className="space-y-4">
      <PageHeader title="Expiry Alerts" subtitle="Items nearing expiry date" backHref="/admin/inventory/stock-dashboard" />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const key = card.label.toLowerCase().includes("critical")
            ? "critical"
            : card.label.toLowerCase().includes("high")
            ? "high"
            : card.label.toLowerCase().includes("medium")
            ? "medium"
            : "low";
          return (
            <Card key={card.label} className={`p-4 ${toneClasses[key]}`}>
              <p className="text-sm font-semibold">{card.label}</p>
              <p className="mt-2 text-2xl font-bold">{card.value}</p>
            </Card>
          );
        })}
      </div>
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className="text-amber-600">⚠️</span>
            <h3 className="text-lg font-semibold text-slate-900">Expiring Items ({items.length})</h3>
          </div>
          <button className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
            <Download className="h-4 w-4" />
            Export Report
          </button>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-4 py-2">Item Name</th>
                <th className="px-4 py-2">Quantity</th>
                <th className="px-4 py-2">Batch Number</th>
                <th className="px-4 py-2">Expiry Date</th>
                <th className="px-4 py-2">Days Left</th>
                <th className="px-4 py-2">Severity</th>
                <th className="px-4 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.name} className="text-slate-800">
                  <td className="px-4 py-3 font-semibold">{item.name}</td>
                  <td className="px-4 py-3">{item.qty}</td>
                  <td className="px-4 py-3">{item.batch}</td>
                  <td className="px-4 py-3">{item.expiry}</td>
                  <td className="px-4 py-3">{item.days} days</td>
                  <td className="px-4 py-3">
                    <Badge label={item.severity} tone={item.severity} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Take Action</button>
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
