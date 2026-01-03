"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Download } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";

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
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState(""); // ← New search state
  const cleanBase = base.replace(/\/+$/g, "");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/expiry-alerts`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        const data = await res.json();
        setCards(data.cards || []);
        setItems(data.items || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  // Search + Date Filter Logic
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Search by Item Name, Quantity, Batch Number
      const matchesSearch = !searchQuery.trim()
        ? true
        : item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          String(item.qty).includes(searchQuery) ||
          item.batch.toLowerCase().includes(searchQuery.toLowerCase());

      // Date filter on expiry date
      const exp = new Date(item.expiry).getTime();
      const afterFrom = fromDate ? exp >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate ? exp <= new Date(toDate + "T23:59:59").getTime() : true;

      return matchesSearch && afterFrom && beforeTo;
    });
  }, [items, searchQuery, fromDate, toDate]);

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
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className="text-amber-600">⚠️</span>
            <h3 className="text-lg font-semibold text-slate-900">
              Expiring Items ({filteredItems.length})
            </h3>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* ← NEW SEARCH BOX */}
            <input
              type="text"
              placeholder="Search by Item Name, Quantity, or Batch Number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-96 px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            />

            <div className="flex gap-3">
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                Filters {showFilters ? "▲" : "▼"}
              </button>

              <button
                onClick={async () => {
                  const headers = ["Item Name", "Quantity", "Batch Number", "Expiry Date", "Days Left", "Severity"];
                  const rows = filteredItems.map((i: any) => [i.name, i.qty, i.batch, i.expiry, i.days, i.severity]);
                  try {
                    const res = await fetch(`${cleanBase}/export/csv`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
                      body: JSON.stringify({ page: "expiry-alerts", headers, rows }),
                    });
                    if (!res.ok) throw new Error("Export failed");
                    alert("Export saved to backend data folder");
                  } catch (err: any) {
                    alert(err.message || "Export failed");
                  }
                }}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition"
              >
                <Download className="h-4 w-4" />
                Export Report
              </button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
            <DateInput label="Expiry From" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput label="Expiry Until" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-slate-600 font-medium">
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3 text-center">Quantity</th>
                <th className="px-4 py-3">Batch Number</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3 text-center">Days Left</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    No expiring items found matching your search and filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={`${item.name}-${item.batch}`} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900">{item.name}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-900">{item.qty}</td>
                    <td className="px-4 py-3 text-slate-700">{item.batch}</td>
                    <td className="px-4 py-3 text-slate-700">{item.expiry}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-semibold ${item.days <= 30 ? "text-rose-600" : item.days <= 90 ? "text-amber-600" : "text-slate-700"}`}>
                        {item.days} days
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={item.severity} tone={item.severity.toLowerCase()} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        className="rounded-lg border border-slate-300 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                        onClick={async () => {
                          try {
                            await fetch(`${base}/audit/log`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
                              body: JSON.stringify({
                                action: "Expiry Action",
                                details: `Action taken on ${item.name} batch ${item.batch}`,
                                user: "user.admin@osmcl.com",
                                meta: item,
                              }),
                            });
                            alert("Action recorded in audit log.");
                          } catch (err: any) {
                            alert(err.message || "Failed to record action");
                          }
                        }}
                      >
                        Take Action
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}