"use client";

import { useEffect, useState, ChangeEvent } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { DateInput } from "@/app/components/DateInput";
import { useSearchParams } from "next/navigation";

type Challan = {
  id: string;
  from: { level: string; district?: string; block?: string };
  to: { level: string; district?: string; block?: string };
  initiatedBy: string;
  role?: string;
  remark?: string;
  status?: string;
  createdAt: string;
  lines: { assetId: string; assetName?: string; quantity: number; unit?: string; remark?: string }[];
};

export default function ChallanHistoryPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const params = useSearchParams();
  const highlightId = params.get("highlight");

  const [list, setList] = useState<Challan[]>([]);
  const [filtered, setFiltered] = useState<Challan[]>([]);
  const [selected, setSelected] = useState<Challan | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${base}/challans`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!res.ok) throw new Error("Failed to load challans");
        const data = await res.json();
        setList(data || []);
        setFiltered(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (base) load();
  }, [base]);

  // Combined filtering: date + search
  useEffect(() => {
    let results = list;

    // Date filter
    if (fromDate || toDate) {
      results = results.filter((c) => {
        const created = new Date(c.createdAt).getTime();
        const afterFrom = fromDate ? created >= new Date(fromDate).getTime() : true;
        const beforeTo = toDate ? created <= new Date(toDate + "T23:59:59").getTime() : true;
        return afterFrom && beforeTo;
      });
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      results = results.filter((c) => {
        const fromText = `${c.from.level} ${c.from.district || ""} ${c.from.block || ""}`.toLowerCase();
        const toText = `${c.to.level} ${c.to.district || ""} ${c.to.block || ""}`.toLowerCase();
        return (
          c.id.toLowerCase().includes(query) ||
          fromText.includes(query) ||
          toText.includes(query) ||
          c.initiatedBy.toLowerCase().includes(query)
        );
      });
    }

    setFiltered(results);
  }, [list, fromDate, toDate, searchQuery]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Challan / Receipt History"
        subtitle="All generated challans for asset movements"
        backHref="/admin/dashboard"
      />

      <Card className="p-6">
        <div className="flex flex-col gap-6">
          {/* Header: Count + Filters Button */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-lg font-semibold text-slate-900">
                {loading ? "Loading challans..." : `${filtered.length} challan${filtered.length !== 1 ? "s" : ""}`}
              </p>
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="self-start rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              {showFilters ? "Hide" : "Show"} Filters
            </button>
          </div>

          {/* Filters Row */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <DateInput
                label="From Date"
                value={fromDate}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setFromDate(e.target.value)}
              />
              <DateInput
                label="To Date"
                value={toDate}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setToDate(e.target.value)}
              />
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by ID, From, To, or User..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 pl-10 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-600 font-medium">
                  <th className="px-4 py-3">Challan ID</th>
                  <th className="px-4 py-3">From</th>
                  <th className="px-4 py-3">To</th>
                  <th className="px-4 py-3">Initiated By</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      Loading challans...
                    </td>
                  </tr>
                )}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      {searchQuery || fromDate || toDate
                        ? "No challans match your filters."
                        : "No challans generated yet."}
                    </td>
                  </tr>
                )}
                {!loading &&
                  filtered.map((c) => (
                    <tr
                      key={c.id}
                      className={`transition ${highlightId === c.id
                          ? "bg-amber-50 border-l-4 border-amber-500"
                          : "hover:bg-slate-50"
                        }`}
                    >
                      <td className="px-4 py-4 font-semibold text-slate-900">{c.id}</td>
                      <td className="px-4 py-4 text-slate-700">
                        {c.from.level}
                        {c.from.district && ` / ${c.from.district}`}
                        {c.from.block && ` / ${c.from.block}`}
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        {c.to.level}
                        {c.to.district && ` / ${c.to.district}`}
                        {c.to.block && ` / ${c.to.block}`}
                      </td>
                      <td className="px-4 py-4 text-slate-700">{c.initiatedBy}</td>
                      <td className="px-4 py-4 text-slate-600">{formatDate(c.createdAt)}</td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => setSelected(c)}
                          className="rounded-lg bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 transition"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 overflow-y-auto">
          <Card className="w-full max-w-4xl p-8 my-8 shadow-2xl bg-white">
            <div className="flex items-center justify-between mb-8">
              <div>
                <p className="text-sm uppercase tracking-wide text-slate-500">Challan ID</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{selected.id}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
              <Info
                label="From"
                value={`${selected.from.level}${selected.from.district ? " / " + selected.from.district : ""}${selected.from.block ? " / " + selected.from.block : ""}`}
              />
              <Info
                label="To"
                value={`${selected.to.level}${selected.to.district ? " / " + selected.to.district : ""}${selected.to.block ? " / " + selected.to.block : ""}`}
              />
              <Info label="Initiated By" value={selected.initiatedBy} />
              {/* {selected.status && <Info label="Status" value={selected.status} />} */}
              <Info label="Date & Time" value={formatDate(selected.createdAt)} />
              <Info label="Remark" value={selected.remark || "No remarks"} />
            </div>

            <div>
              <p className="text-xl font-semibold text-slate-800 mb-4">Transferred Items</p>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-slate-600 font-medium">
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3 text-right">Quantity</th>
                      <th className="px-5 py-3">Unit</th>
                      <th className="px-5 py-3">Remark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selected.lines.map((l, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-5 py-4 font-medium text-slate-900">
                          {l.assetName || l.assetId}
                        </td>
                        <td className="px-5 py-4 text-right font-bold text-slate-900">
                          {l.quantity}
                        </td>
                        <td className="px-5 py-4 text-slate-600">{l.unit || "units"}</td>
                        <td className="px-5 py-4 text-slate-600 italic">
                          {l.remark || selected.remark || "-"}
                        </td>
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
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-medium text-slate-900">{value.trim() || "-"}</p>
    </div>
  );
}