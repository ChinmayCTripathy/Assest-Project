"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

export default function LowStockAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [items, setItems] = useState<any[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/low-stock`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setItems(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const createPO = async (item: any) => {
    setMessage(null);
    try {
      const role =
        typeof window !== "undefined"
          ? sessionStorage.getItem("userRole") || localStorage.getItem("userRole")
          : null;
      const userEmail =
        typeof window !== "undefined"
          ? sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail")
          : null;
      const res = await fetch(`${base}/purchase-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(role ? { "x-user-role": role } : {}),
          ...(userEmail ? { "x-user-email": userEmail } : {}),
        },
        body: JSON.stringify({
          item: item.item,
          currentStock: item.currentStock,
          minRequired: item.minRequired,
          reorderPoint: item.reorderPoint,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setMessage("PO created successfully.");
    } catch (err) {
      setMessage("Failed to create PO");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Low Stock Alerts" subtitle="Items that need restocking" backHref="/admin/inventory/stock-dashboard" />
      <Card className="border-2 border-rose-100 bg-rose-50 p-4">
        <div className="flex items-center gap-2 text-slate-900">
          <span className="text-lg text-rose-500">⚠️</span>
          <div>
            <p className="text-lg font-semibold">Low Stock Items ({items.length})</p>
            <p className="text-sm text-rose-600">Require immediate restocking</p>
          </div>
        </div>
        {message && <p className="mt-2 text-sm text-slate-700">{message}</p>}
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-3 py-2">Item Name</th>
                <th className="px-3 py-2">Current Stock</th>
                <th className="px-3 py-2">Minimum Required</th>
                <th className="px-3 py-2">Reorder Point</th>
                <th className="px-3 py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100">
              {items.map((item) => (
                <tr key={item.item} className="text-slate-800">
                  <td className="px-3 py-3 font-semibold">{item.item}</td>
                  <td className="px-3 py-3 text-rose-600">{item.currentStock}</td>
                  <td className="px-3 py-3">{item.minRequired}</td>
                  <td className="px-3 py-3">{item.reorderPoint}</td>
                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => createPO(item)}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Create PO
                    </button>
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
