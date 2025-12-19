"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { DateInput } from "@/app/components/DateInput";

type PO = {
  id: string;
  item: string;
  currentStock: number;
  minRequired: number;
  reorderPoint: number;
  quantity: number;
  status: string;
  createdAt: string;
  createdBy: string;
};

export default function PurchaseOrdersPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [list, setList] = useState<PO[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const cleanBase = base.replace(/\/+$/g, "");
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      try {
        const role =
          typeof window !== "undefined"
            ? sessionStorage.getItem("userRole") || localStorage.getItem("userRole")
            : null;
        if (role === "warehouse") {
          router.replace("/admin/dashboard");
          return;
        }
        const res = await fetch(`${base}/purchase-orders`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(role ? { "x-user-role": role } : {}),
          },
        });
        const data = await res.json();
        const ordered = (data || []).sort((a: PO, b: PO) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setList(ordered);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base, router]);

  const filtered = list.filter((po) => {
    const created = new Date(po.createdAt).getTime();
    const afterFrom = fromDate ? created >= new Date(fromDate).getTime() : true;
    const beforeTo = toDate ? created <= new Date(toDate).getTime() : true;
    return afterFrom && beforeTo;
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" subtitle="Replenishment requests" backHref="/admin/inventory/low-stock-alerts" />
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-600">{filtered.length} purchase orders</p>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Filters
          </button>
          <button
            onClick={async () => {
              const headers = ["PO ID", "Item", "Quantity", "Status", "Created"];
              const rows = filtered.map((po) => [po.id, po.item, po.quantity, po.status, po.createdAt]);
              try {
                const res = await fetch(`${cleanBase}/export/csv`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
                  body: JSON.stringify({ page: "purchase-orders", headers, rows }),
                });
                if (!res.ok) throw new Error("Export failed");
                alert("PO list saved to backend data folder");
              } catch (err: any) {
                alert(err.message || "Export failed");
              }
            }}
            className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 md:self-auto"
          >
            Export CSV
          </button>
        </div>
        {showFilters && (
          <div className="mt-2 grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-2">
            <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-3">PO ID</th>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3">Qty</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((po) => (
                <tr key={po.id} className="border-b border-slate-100">
                  <td className="py-2 pr-3 font-semibold text-slate-800">{po.id}</td>
                  <td className="py-2 pr-3">{po.item}</td>
                  <td className="py-2 pr-3">{po.quantity}</td>
                  <td className="py-2 pr-3">{po.status}</td>
                  <td className="py-2 pr-3">{new Date(po.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {!list.length && (
                <tr>
                  <td className="py-3 text-slate-500" colSpan={5}>
                    No purchase orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
