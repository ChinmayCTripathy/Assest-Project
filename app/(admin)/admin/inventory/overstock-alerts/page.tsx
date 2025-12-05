"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { districtsWithBlocks } from "@/lib/mockData/locations";

export default function OverstockAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [items, setItems] = useState<any[]>([]);
  const [district, setDistrict] = useState<string>("");
  const [block, setBlock] = useState<string>("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/overstock`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setItems(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const redistribute = async (item: any) => {
    setMessage(null);
    try {
      await fetch(`${base}/inventory/redistribute`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
        body: JSON.stringify({
          name: item.name,
          quantity: Math.min(item.excessQuantity || 0, item.currentStock || 0),
          toDistrict: district || "Sambalpur",
          toBlock: block || "Block 1",
        }),
      });
      setMessage("Redistribution recorded and challan generated.");
    } catch (err) {
      setMessage("Failed to redistribute.");
    }
  };

  const blocks = districtsWithBlocks.find((d) => d.name === district)?.blocks || [];

  return (
    <div className="space-y-4">
      <PageHeader title="Overstock Alerts" subtitle="Items exceeding optimal stock levels" backHref="/admin/inventory/stock-dashboard" />
      <Card className="border-2 border-amber-100 bg-amber-50 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Overstock Items ({items.length})</h3>
          <div className="flex gap-2">
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setBlock("");
              }}
            >
              <option value="">Select District</option>
              {districtsWithBlocks.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={block}
              onChange={(e) => setBlock(e.target.value)}
            >
              <option value="">Select Block</option>
              {blocks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>
        {message && <p className="mt-2 text-sm text-slate-700">{message}</p>}
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Item Name</th>
                <th className="px-2 py-2">Current Stock</th>
                <th className="px-2 py-2">Maximum Limit</th>
                <th className="px-2 py-2">Excess Quantity</th>
                <th className="px-2 py-2">Value Locked</th>
                <th className="px-2 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {items.map((item) => (
                <tr key={item.name} className="text-slate-800">
                  <td className="px-2 py-2 font-semibold">{item.name}</td>
                  <td className="px-2 py-2 text-amber-600">{item.currentStock}</td>
                  <td className="px-2 py-2">{item.maxLimit}</td>
                  <td className="px-2 py-2">{item.excessQuantity}</td>
                  <td className="px-2 py-2">{item.valueLocked}</td>
                  <td className="px-2 py-2">
                    <button
                      onClick={() => redistribute(item)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Redistribute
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
