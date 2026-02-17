"use client";

import { useEffect, useMemo, useState } from "react";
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState(""); // ← New search state
  const [selected, setSelected] = useState<WarrantyDetail | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/maintenance/warranty-alerts`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        const data = await res.json();
        setRows(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (base) load();
  }, [base]);

  const viewDetail = async (asset: string) => {
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/maintenance/warranty/${encodeURIComponent(asset)}`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      setSelected(data);
    } catch (err) {
      console.error(err);
    }
  };

  // Search + Date Filter Logic
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rows.filter((row) => {
      // Search filter
      const matchesSearch = !q
        ? true
        : row.asset.toLowerCase().includes(q) ||
        row.purchase.toLowerCase().includes(q) ||
        row.warrantyEnd.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q);

      // Date range filter (based on warranty end date)
      const end = new Date(row.warrantyEnd).getTime();
      const afterFrom = fromDate ? end >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate ? end <= new Date(toDate + "T23:59:59").getTime() : true;

      return matchesSearch && afterFrom && beforeTo;
    });
  }, [rows, searchQuery, fromDate, toDate]);

  return (
    <div className="space-y-4">
      <PageHeader title="Warranty Alerts" subtitle="Track warranty status for all assets" backHref="/admin/maintenance/amc-list" />

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span></span> Warranty Status ({filteredRows.length} assets)
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* ← NEW SEARCH BOX */}
            <input
              type="text"
              placeholder="Search by Asset Name, Start/End Date, Status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-80 px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            />

            <button
              onClick={() => setShowFilters((v) => !v)}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              Filters {showFilters ? "▲" : "▼"}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
            <DateInput label="Warranty End From" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput label="Warranty End Until" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr className="text-left text-slate-600 font-medium">
                <th className="px-4 py-3">Asset</th>
                <th className="px-4 py-3">Purchase Date</th>
                <th className="px-4 py-3">Warranty End</th>
                <th className="px-4 py-3 text-center">Days Left</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-500">
                    Loading warranty alerts...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-500">
                    No warranty alerts found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.asset} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-medium text-slate-900">{row.asset}</td>
                    <td className="px-4 py-3 text-slate-700">{row.purchase}</td>
                    <td className="px-4 py-3 text-slate-700">{row.warrantyEnd}</td>
                    <td className="px-4 py-3 text-center font-semibold text-slate-900">
                      {row.daysLeft}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        label={row.status}
                        tone={
                          row.status.toLowerCase().includes("expired")
                            ? "error"
                            : row.status.toLowerCase().includes("expiring")
                              ? "warning"
                              : "success"
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => viewDetail(row.asset)}
                        className="text-sm font-medium text-[#00133c] hover:underline"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Warranty Detail Modal - unchanged */}
      {selected && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setSelected(null)}
        >
          {/* Invisible click blocker – no UI impact */}
          <div
            className="contents"
            onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
          >
            <Card className="w-full max-w-3xl p-6 bg-white shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-slate-500">Warranty Detail</p>
                  <p className="text-xl font-semibold text-slate-900">{selected.asset}</p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Info label="Purchase Date" value={selected.purchaseDate} />
                <Info label="Warranty Start" value={selected.warrantyStart} />
                <Info label="Warranty End" value={selected.warrantyEnd} />
                <Info label="Days Left" value={selected.daysLeft} />
                <Info label="Status" value={selected.status} />
                <Info label="Vendor" value={selected.vendor} />
                <Info label="Contact" value={selected.contact} />
                {selected.relatedAmc && (
                  <Info label="AMC Vendor" value={selected.relatedAmc.vendor} />
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{value || "-"}</p>
    </div>
  );
}