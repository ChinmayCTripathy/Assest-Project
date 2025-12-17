"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { useSearchParams } from "next/navigation";

type Challan = {
  id: string;
  from: { level: string; district?: string; block?: string };
  to: { level: string; district?: string; block?: string };
  initiatedBy: string;
  role?: string;
  remark?: string;
  status: string;
  createdAt: string;
  lines: { assetId: string; assetName?: string; quantity: number; unit?: string }[];
};

export default function ChallanHistoryPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const params = useSearchParams();
  const highlightId = params.get("highlight");
  const [list, setList] = useState<Challan[]>([]);
  const [selected, setSelected] = useState<Challan | null>(null);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${base}/challans`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        const data = await res.json();
        setList(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (base) load();
  }, [base]);

  const filtered = list.filter((c) => {
    const created = new Date(c.createdAt).getTime();
    const afterFrom = fromDate ? created >= new Date(fromDate).getTime() : true;
    const beforeTo = toDate ? created <= new Date(toDate).getTime() : true;
    return afterFrom && beforeTo;
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Challan / Receipt History" subtitle="Receipts generated for asset movements" backHref="/admin/dashboard" />

      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-slate-600">{loading ? "Loading..." : `${filtered.length} challans`}</p>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Filters
          </button>
        </div>
        {showFilters && (
          <div className="mt-2 grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-2 lg:grid-cols-4">
            <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-3">Challan ID</th>
                <th className="py-2 pr-3">From</th>
                <th className="py-2 pr-3">To</th>
                <th className="py-2 pr-3">Initiated By</th>
                <th className="py-2 pr-3">Created</th>
                <th className="py-2 pr-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className={`border-b border-slate-100 ${highlightId === c.id ? "bg-amber-50" : ""}`}>
                  <td className="py-2 pr-3 font-semibold text-slate-800">{c.id}</td>
                  <td className="py-2 pr-3">{`${c.from.level}${c.from.district ? " / " + c.from.district : ""}${c.from.block ? " / " + c.from.block : ""}`}</td>
                  <td className="py-2 pr-3">{`${c.to.level}${c.to.district ? " / " + c.to.district : ""}${c.to.block ? " / " + c.to.block : ""}`}</td>
                  <td className="py-2 pr-3">{c.initiatedBy}</td>
                  <td className="py-2 pr-3">{new Date(c.createdAt).toLocaleString()}</td>
                  <td className="py-2 pr-3">
                    <button
                      onClick={() => setSelected(c)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
              {!list.length && !loading && (
                <tr>
                  <td className="py-4 text-slate-500" colSpan={6}>
                    No challans yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-3xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Challan</p>
                <p className="text-xl font-semibold text-slate-900">{selected.id}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-full border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Info label="From" value={`${selected.from.level} ${selected.from.district || ""} ${selected.from.block || ""}`} />
              <Info label="To" value={`${selected.to.level} ${selected.to.district || ""} ${selected.to.block || ""}`} />
              <Info label="Initiated By" value={selected.initiatedBy} />
              <Info label="Status" value={selected.status} />
              <Info label="Created" value={new Date(selected.createdAt).toLocaleString()} />
              <Info label="Remark" value={selected.remark || "-"} />
            </div>
            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-800">Line Items</p>
              <div className="mt-2 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="text-left text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className="py-2 pr-3">Asset</th>
                      <th className="py-2 pr-3">Quantity</th>
                      <th className="py-2 pr-3">Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.lines.map((l, idx) => (
                      <tr key={idx} className="border-b border-slate-100">
                        <td className="py-2 pr-3">{l.assetName || l.assetId}</td>
                        <td className="py-2 pr-3">{l.quantity}</td>
                        <td className="py-2 pr-3">{l.unit || "units"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
