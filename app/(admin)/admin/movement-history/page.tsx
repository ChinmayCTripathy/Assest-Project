"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import Link from "next/link";
import { ChevronDown, ChevronRight, Filter } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";
import { formatINR, formatDateTime } from "@/app/lib/formatters";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";



type MovementItem = {
  title?: string;
  description?: string;
  by: string;
  status: string;
  time: string;
  state?: string;
  district?: string;
  block?: string;
};

type MovementLogRow = {
  date: string;
  from: string;
  to: string;
  by: string;
  reason: string;
  status: string;
  state?: string;
  district?: string;
  block?: string;
};

type AssetMovementBundle = {
  assetId: string;
  assetName: string;
  level?: string;
  district?: string;
  block?: string;
  location?: string;
  latest: MovementLogRow | null;
  timeline: MovementItem[];
  log: MovementLogRow[];
};

export default function MovementHistoryPage() {
  const params = useSearchParams();
  const assetIdParam = params.get("assetId") || "";
  const [bundles, setBundles] = useState<AssetMovementBundle[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [historyModalAsset, setHistoryModalAsset] = useState<AssetMovementBundle | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [userMeta] = useState(() => {
    if (typeof window === "undefined") return { email: "", level: "state", district: "", block: "" } as any;
    return {
      email: sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "",
      level: (sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel")) as any || "state",
      district: sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict") || "",
      block: sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock") || "",
    };
  });

  const downloadHistoryPdf = () => {
    if (!historyModalAsset) return; // 👈 TS safety guard

    const doc = new jsPDF("landscape", "mm", "a4");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Asset Movement History", 148, 20, { align: "center" });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    doc.text(`Asset Name : ${historyModalAsset.assetName}`, 14, 30);
    doc.text(`Asset ID : ${historyModalAsset.assetId}`, 14, 36);

    const tableBody = historyModalAsset.log.map((row) => [
      formatDateTime(row.date),
      row.from || "-",
      row.to || "-",
      row.by || "-",
      row.reason || "-",
      row.state || "-",
      row.district || "-",
      row.block || "-"
    ]);

    autoTable(doc, {
      startY: 42,
      head: [[
        "Date & Time",
        "From",
        "To",
        "Moved By",
        "Reason",
        "State",
        "District",
        "Block"
      ]],
      body: tableBody,
      theme: "grid",
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: 255,
        fontStyle: "bold",
        fontSize: 9
      },
      bodyStyles: {
        fontSize: 9
      }
    });

    doc.save(`Asset_Movement_History_${historyModalAsset.assetId}.pdf`);
  };



  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };
  const backendBase = normalizeBase();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/assets/movements/all`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(userMeta.email ? { "x-user-email": userMeta.email } : {}),
            ...(userMeta.level ? { "x-user-level": userMeta.level } : {}),
            ...(userMeta.district ? { "x-user-district": userMeta.district } : {}),
            ...(userMeta.block ? { "x-user-block": userMeta.block } : {}),
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load movements");
        const data = await res.json();
        setBundles(data || []);
        // if (assetIdParam && data?.length) {
        //   const exists = data.find((b: any) => b.assetId === assetIdParam);
        //   setOpenId(exists ? assetIdParam : data[0]?.assetId || null);
        // } else if (data?.length) {
        //   setOpenId(data[0].assetId);
        // }
      } catch (err: any) {
        setError(err.message || "Failed to load movement history");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [backendBase, assetIdParam, userMeta.email, userMeta.level, userMeta.district, userMeta.block]);

  const filteredBundles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bundles.filter((bundle) => {
      const inSearch = !q
        ? true
        : [bundle.assetName, bundle.assetId, bundle.level, bundle.district, bundle.block, bundle.location]
          .filter(Boolean)
          .some((f) => String(f).toLowerCase().includes(q)) ||
        bundle.log?.some((row) =>
          [row.date, row.from, row.to, row.by, row.reason, row.status, row.state, row.district, row.block]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(q))
        ) ||
        bundle.timeline?.some((item) =>
          [item.title, item.description, item.by, item.status, item.state, item.district, item.block, item.time]
            .filter(Boolean)
            .some((field) => String(field).toLowerCase().includes(q))
        );

      const inDateRange = bundle.log?.some((row) => {
        const ts = new Date(row.date).getTime();
        const afterFrom = fromDate ? ts >= new Date(fromDate).getTime() : true;
        const beforeTo = toDate ? ts <= new Date(toDate).getTime() : true;
        return afterFrom && beforeTo;
      });

      return inSearch && (inDateRange || (!fromDate && !toDate));
    });
  }, [bundles, search, fromDate, toDate]);

  return (
    <div className="space-y-4">
      <PageHeader title="Asset Movement History" subtitle="Review movements across all assets" backHref="/admin/asset-list" />

      <Card className="p-4 space-y-2">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-96"
            placeholder="Search by asset, from/to, reason, state, district, block..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Filter className="h-4 w-4" /> Filters
          </button>
        </div>
        {showFilters && (
          <div className="grid gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-2">
            <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
        )}
      </Card>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : (
        <div className="space-y-3">
          {filteredBundles.map((bundle) => {
            const isOpen = openId === bundle.assetId;
            const latest = bundle.latest || bundle.log?.[bundle.log.length - 1] || null;
            return (
              <Card key={bundle.assetId} className="p-4">
                <button
                  className="flex w-full items-center justify-between gap-3 text-left"
                  onClick={() => setOpenId(isOpen ? null : bundle.assetId)}
                >
                  <div className="flex items-center gap-3">
                    {isOpen ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{bundle.assetName}</p>
                      <p className="text-xs text-slate-600">{bundle.assetId}</p>
                      <p className="text-xs text-slate-500">
                        Level: {bundle.level || "state"}
                        {bundle.district ? ` • District: ${bundle.district}` : ""}
                        {bundle.block ? ` • Block: ${bundle.block}` : ""}
                        {bundle.location ? ` • Location: ${bundle.location}` : ""}
                      </p>
                    </div>
                  </div>
                  {latest && (
                    <div className="flex flex-col items-end text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Latest: {latest.reason || latest.status}</span>
                      <span>{formatDateTime(latest.date)}</span>
                      <span>
                        {latest.from} → {latest.to}
                      </span>
                    </div>
                  )}
                </button>

                {isOpen && (
                  <div className="mt-4 space-y-4">
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-px bg-blue-200" />
                      <div className="space-y-4">
                        {bundle.timeline.map((item, idx) => (
                          <div key={idx} className="relative ml-8 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                            <span className="absolute -left-6 top-5 h-3 w-3 rounded-full bg-blue-600 border-4 border-white shadow" />
                            <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                              <span>{item.title}</span>
                              <span className="text-slate-500">{formatDateTime(item.time)}</span>
                            </div>
                            <p className="text-sm text-slate-600">{item.description}</p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              {item.state && <span>State: {item.state}</span>}
                              {item.district && <span>District: {item.district}</span>}
                              {item.block && <span>Block: {item.block}</span>}
                            </div>
                            <Badge label={item.status} tone="low" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={() => setHistoryModalAsset(bundle)}
                        className="w-full rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        View Full History Table
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {historyModalAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setHistoryModalAsset(null)}   // ✅ outside click closes
        >
          <div
            className="flex h-full max-h-[85vh] w-full max-w-7xl flex-col rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}       // ✅ prevent close on inside click
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {historyModalAsset.assetName}
                </h3>
                <p className="text-sm text-slate-500">
                  History Log • {historyModalAsset.assetId}
                </p>
              </div>

              {/* Close Icon */}
              <button
                onClick={() => setHistoryModalAsset(null)}
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
                aria-label="Close"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto p-5">
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-slate-500">
                      <th className="px-4 py-3 font-semibold">Date & Time</th>
                      <th className="px-4 py-3 font-semibold">Asset</th>
                      <th className="px-4 py-3 font-semibold">From</th>
                      <th className="px-4 py-3 font-semibold">To</th>
                      <th className="px-4 py-3 font-semibold">Moved By</th>
                      <th className="px-4 py-3 font-semibold">Reason</th>
                      <th className="px-4 py-3 font-semibold">Level Details</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 bg-white">
                    {historyModalAsset.log.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-slate-500"
                        >
                          No movements recorded.
                        </td>
                      </tr>
                    )}

                    {historyModalAsset.log.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 text-slate-700">
                        <td className="px-4 py-3 whitespace-nowrap">
                          {formatDateTime(row.date)}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col text-xs">
                            <span className="font-semibold text-slate-900">
                              {historyModalAsset.assetName}
                            </span>
                            <span className="text-slate-500">
                              {historyModalAsset.assetId}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3">{row.from}</td>
                        <td className="px-4 py-3">{row.to}</td>
                        <td className="px-4 py-3">{row.by}</td>
                        <td className="px-4 py-3">{row.reason}</td>

                        <td className="px-4 py-3 text-xs text-slate-500">
                          <div className="space-y-0.5">
                            {row.state && (
                              <div>
                                <span className="font-medium text-slate-400">
                                  State:
                                </span>{" "}
                                {row.state}
                              </div>
                            )}
                            {row.district && (
                              <div>
                                <span className="font-medium text-slate-400">
                                  District:
                                </span>{" "}
                                {row.district}
                              </div>
                            )}
                            {row.block && (
                              <div>
                                <span className="font-medium text-slate-400">
                                  Block:
                                </span>{" "}
                                {row.block}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 p-4">
              <button
                onClick={downloadHistoryPdf}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 transition"
              >
                Download PDF
              </button>
            </div>


          </div>
        </div>
      )}

      <div className="text-xs text-slate-500">
        <Link className="text-[#00133c] hover:underline" href="/admin/asset-list">
          Back to Asset List
        </Link>
      </div>
    </div>
  );
}
