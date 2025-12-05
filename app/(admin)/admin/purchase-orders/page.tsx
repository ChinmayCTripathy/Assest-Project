"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";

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

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/purchase-orders`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setList(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" subtitle="Replenishment requests" backHref="/admin/inventory/low-stock-alerts" />
      <Card className="p-4">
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
              {list.map((po) => (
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
