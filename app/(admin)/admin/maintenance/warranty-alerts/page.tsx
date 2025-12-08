"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { DateInput } from "@/app/components/DateInput";

type Warranty = {
  asset: string;
  purchase: string;
  warrantyEnd: string;
  daysLeft: string;
  status: string;
};

type WarrantyDetail = Warranty & {
  vendor: string;
  contact: string;
  purchaseDate: string;
  warrantyStart: string;
  relatedAmc?: any;
};

export default function WarrantyAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [rows, setRows] = useState<Warranty[]>([]);
  const [selected, setSelected] = useState<WarrantyDetail | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/maintenance/warranty-alerts`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setRows(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const viewDetail = async (asset: string) => {
    try {
      const res = await fetch(`${base}/maintenance/warranty/${encodeURIComponent(asset)}`, { headers: { "ngrok-skip-browser-warning": "true" } });
      if (!res.ok) return;
      const data = await res.json();
      setSelected(data);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredRows = rows.filter((row) => {
    const end = new Date(row.warrantyEnd).getTime();
    const afterFrom = fromDate ? end >= new Date(fromDate).getTime() : true;
    const beforeTo = toDate ? end <= new Date(toDate).getTime() : true;
    return afterFrom && beforeTo;
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Warranty Alerts" subtitle="Track warranty status for all assets" backHref="/admin/maintenance/amc-list" />
      <Card className="p-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span>🛡️</span> Warranty Status
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Filters
          </button>
        </div>
        {showFilters && (
          <div className="mt-2 grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2">
            <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Asset</th>
                <th className="px-2 py-2">Purchase Date</th>
                <th className="px-2 py-2">Warranty End</th>
                <th className="px-2 py-2">Days Left</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr key={row.asset} className="text-slate-800">
                  <td className="px-2 py-2 font-semibold">{row.asset}</td>
                  <td className="px-2 py-2">{row.purchase}</td>
                  <td className="px-2 py-2">{row.warrantyEnd}</td>
                  <td className="px-2 py-2">{row.daysLeft}</td>
                  <td className="px-2 py-2">
                    <Badge label={row.status} tone={row.status === "expired" ? "critical" : row.status === "expiring" ? "high" : "low"} />
                  </td>
                  <td className="px-2 py-2">
                    <button
                      onClick={() => viewDetail(row.asset)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-3xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Warranty Detail</p>
                <p className="text-xl font-semibold text-slate-900">{selected.asset}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-full border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Info label="Purchase Date" value={selected.purchaseDate} />
              <Info label="Warranty Start" value={selected.warrantyStart} />
              <Info label="Warranty End" value={selected.warrantyEnd} />
              <Info label="Days Left" value={selected.daysLeft} />
              <Info label="Status" value={selected.status} />
              <Info label="Vendor" value={selected.vendor} />
              <Info label="Contact" value={selected.contact} />
              {selected.relatedAmc && <Info label="AMC Vendor" value={selected.relatedAmc.vendor} />}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
