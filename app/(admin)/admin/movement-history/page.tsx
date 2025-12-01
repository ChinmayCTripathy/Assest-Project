"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import Link from "next/link";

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

export default function MovementHistoryPage() {
  const params = useSearchParams();
  const assetIdParam = params.get("assetId") || "";
  const [timeline, setTimeline] = useState<MovementItem[]>([]);
  const [log, setLog] = useState<MovementLogRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assetId, setAssetId] = useState(assetIdParam);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        let targetId = assetIdParam;
        if (!targetId) {
          const listRes = await fetch(`${base}/api/assets/admin-list`);
          if (listRes.ok) {
            const list = await listRes.json();
            if (Array.isArray(list) && list.length > 0) {
              targetId = list[0].id;
              setAssetId(list[0].id);
            }
          }
        }
        const effectiveId = targetId || "AST-2025-1234";
        const res = await fetch(`${base}/api/assets/${encodeURIComponent(effectiveId)}/movements`);
        if (!res.ok) throw new Error("Failed to load movements");
        const data = await res.json();
        setTimeline(data.timeline || []);
        setLog(data.log || []);
      } catch (err: any) {
        setError(err.message || "Failed to load movement history");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base, assetIdParam, base]);

  const filteredLog = useMemo(() => {
    if (!search.trim()) return log;
    const q = search.toLowerCase();
    return log.filter((row) =>
      [row.date, row.from, row.to, row.by, row.reason, row.status, row.state, row.district, row.block]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [log, search]);

  const filteredTimeline = useMemo(() => {
    if (!search.trim()) return timeline;
    const q = search.toLowerCase();
    return timeline.filter((item) =>
      [item.title, item.description, item.by, item.status, item.state, item.district, item.block, item.time]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [timeline, search]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Asset Movement History"
        subtitle={assetId ? `History for ${assetId}` : "Track all movements for asset"}
        backHref="/admin/asset-list"
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-80"
          placeholder="Search movements (from, to, reason, state, district, block)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!assetId && (
          <p className="text-xs text-slate-500">
            Tip: open from Asset List “History” to view a specific asset.
          </p>
        )}
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : (
        <>
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Movement Timeline</h3>
            <div className="mt-4 relative">
              <div className="absolute left-4 top-0 bottom-0 w-px bg-blue-200" />
              <div className="space-y-4">
                {timeline.map((item, idx) => (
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
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Detailed Movement Log</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="px-2 py-2">Date & Time</th>
                    <th className="px-2 py-2">From</th>
                    <th className="px-2 py-2">To</th>
                    <th className="px-2 py-2">Moved By</th>
                    <th className="px-2 py-2">Reason</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLog.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-2 py-4 text-center text-slate-500">
                        No movements match your search.
                      </td>
                    </tr>
                  )}
                  {filteredLog.map((row, idx) => (
                    <tr key={idx} className="text-slate-800">
                      <td className="px-2 py-2">{row.date}</td>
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
          </Card>
        </>
      )}
      <div className="text-xs text-slate-500">
        <Link className="text-[#00133c] hover:underline" href="/admin/asset-list">
          Back to Asset List
        </Link>
      </div>
    </div>
  );
}
