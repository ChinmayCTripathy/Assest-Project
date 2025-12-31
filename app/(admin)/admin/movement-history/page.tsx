"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import Link from "next/link";
import { ChevronDown, ChevronRight, Filter } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";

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
  const [openId, setOpenId] = useState<string | null>(assetIdParam || null);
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
  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };
  const backendBase = normalizeBase();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${backendBase}/assets/movements/all`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(userMeta.email ? { "x-user-email": userMeta.email } : {}),
            ...(userMeta.level ? { "x-user-level": userMeta.level } : {}),
            ...(userMeta.district ? { "x-user-district": userMeta.district } : {}),
            ...(userMeta.block ? { "x-user-block": userMeta.block } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load movements");
        const data = await res.json();
        setBundles(data || []);
        if (assetIdParam && data?.length) {
          const exists = data.find((b: any) => b.assetId === assetIdParam);
          setOpenId(exists ? assetIdParam : data[0]?.assetId || null);
        } else if (data?.length) {
          setOpenId(data[0].assetId);
        }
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
                      <span>{latest.date}</span>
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
                              <span className="text-slate-500">{item.time}</span>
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

                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="text-left text-slate-500">
                            <th className="px-2 py-2">Date & Time</th>
                            <th className="px-2 py-2">Asset</th>
                            <th className="px-2 py-2">From</th>
                            <th className="px-2 py-2">To</th>
                            <th className="px-2 py-2">Moved By</th>
                            {/* <th className="px-2 py-2">Reason</th> */}
                            <th className="px-2 py-2">Status</th>
                            <th className="px-2 py-2">Level</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {bundle.log.length === 0 && (
                            <tr>
                              <td colSpan={8} className="px-2 py-4 text-center text-slate-500">
                                No movements recorded.
                              </td>
                            </tr>
                          )}
                          {bundle.log.map((row, idx) => (
                            <tr key={idx} className="text-slate-800">
                              <td className="px-2 py-2 whitespace-nowrap">{row.date}</td>
                              <td className="px-2 py-2">
                                <div className="flex flex-col text-xs">
                                  <span className="font-semibold text-slate-900">{bundle.assetName}</span>
                                  <span className="text-slate-500">{bundle.assetId}</span>
                                </div>
                              </td>
                              <td className="px-2 py-2">{row.from}</td>
                              <td className="px-2 py-2">{row.to}</td>
                              <td className="px-2 py-2">{row.by}</td>
                              <td className="px-2 py-2">{row.reason}</td>
                              <td className="px-2 py-2">
                                <Badge label={row.status} tone="low" />
                              </td>
                              <td className="px-2 py-2 text-xs text-slate-600">
                                <div className="flex flex-col">
                                  {row.state && <span>State: {row.state}</span>}
                                  {row.district && <span>District: {row.district}</span>}
                                  {row.block && <span>Block: {row.block}</span>}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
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
