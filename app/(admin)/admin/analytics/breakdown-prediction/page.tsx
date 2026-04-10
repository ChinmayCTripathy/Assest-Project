"use client";
import { useEffect, useState, useRef } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import { useRouter } from "next/navigation";
import { BrainCircuit, Loader2, RefreshCcw, AlertCircle, X } from "lucide-react";
import { formatINR } from "@/app/lib/formatters";

type BreakdownData = {
  kpis: { label: string; value: number }[];
  risks: { assetId: string; asset: string; score: number; risk: string; department: string; action: string; reason: string; lastIncident: string }[];
};

export default function BreakdownPredictionPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const router = useRouter();
  const [data, setData] = useState<BreakdownData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);

  // Modal State
  const [detailAsset, setDetailAsset] = useState<any | null>(null);
  const detailModalRef = useRef<HTMLDivElement>(null);

  // Auto-load cached prediction on mount
  useEffect(() => {
    const loadCached = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${base}/maintenance/breakdown-prediction`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "Authorization": `Bearer ${localStorage.getItem("token")}`,
          },
        });
        if (!res.ok) throw new Error("Failed to load predictions");
        const json = await res.json();
        setData(json);
        setGenerated(true);
      } catch (err: any) {
        console.error("Failed to load cached predictions:", err);
      } finally {
        setLoading(false);
      }
    };
    if (base) loadCached();
  }, [base]);

  const generatePrediction = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${base}/maintenance/breakdown-prediction?refresh=true`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!res.ok) throw new Error("Failed to generate predictions");
      const json = await res.json();
      setData(json);
      setGenerated(true);
    } catch (err: any) {
      setError(err.message || "AI Analysis failed. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  // Click outside to close modal
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (detailModalRef.current && !detailModalRef.current.contains(event.target as Node)) {
        setDetailAsset(null);
      }
    }
    if (detailAsset) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [detailAsset]);

  const handleViewDetails = async (assetId: string, assetName: string) => {
    try {
      // Try fetching AMC details which contains asset info
      // Support finding by ID or Name
      const identifier = assetId || assetName;
      const res = await fetch(`${base}/maintenance/amc/${identifier}`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (res.ok) {
        const json = await res.json();
        setDetailAsset(json);
      } else {
        // If no AMC found, maybe fallback to basic details or show partial
        setDetailAsset({
          asset: assetName,
          assetId: assetId,
          vendor: "No Active AMC",
          status: "Unknown",
          cost: "0",
          start: "-",
          end: "-"
        });
      }
    } catch (err) {
      console.error(err);
      alert("Failed to load details");
    }
  };

  if (!data) return <div className="p-8 text-center text-slate-500">Loading AI predictions...</div>;

  // KPIs Mapping
  const predictedFailures = data.kpis?.find(k => k.label.includes("Predicted Failures"))?.value || 0;
  const highRiskAssets = data.kpis?.find(k => k.label.includes("High-Risk"))?.value || 0;
  const criticalDepts = data.kpis?.find(k => k.label.includes("Critical Departments"))?.value || 0;

  const risks = data?.risks || [];

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <PageHeader title="Breakdown Prediction" subtitle="AI-powered failure prediction & prevention" backHref="/admin/ai-analytics/insights" />
        <button
          onClick={generatePrediction}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
          {generated ? "Regenerate Prediction" : "Generate Prediction"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 p-4 text-rose-600 flex items-center gap-2 border border-rose-100">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      {loading && (
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl bg-white shadow-sm border border-slate-200">
          <Loader2 className="mb-4 h-10 w-10 animate-spin text-emerald-600" />
          <p className="text-slate-600">Analyzing asset failure patterns...</p>
        </div>
      )}

      {data && !loading && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-4 bg-rose-50 border-rose-100">
              <p className="text-sm font-semibold text-rose-700">Predicted Failures (Month)</p>
              <p className="mt-2 text-3xl font-bold text-rose-900">{predictedFailures}</p>
            </Card>
            <Card className="p-4 bg-amber-50 border-amber-100">
              <p className="text-sm font-semibold text-amber-700">High-Risk Assets</p>
              <p className="mt-2 text-3xl font-bold text-amber-900">{highRiskAssets}</p>
            </Card>
            <Card className="p-4 bg-blue-50 border-blue-100">
              <p className="text-sm font-semibold text-blue-700">Critical Departments</p>
              <p className="mt-2 text-3xl font-bold text-blue-900">{criticalDepts}</p>
            </Card>
          </div>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-4">
              <span>🧠</span> AI Failure Insights
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-left text-slate-500">
                    <th className="py-3 px-4">Asset</th>
                    <th className="py-3 px-4">AI Analysis</th>
                    <th className="py-3 px-4">Risk Level</th>
                    <th className="py-3 px-4">Risk Score</th>
                    <th className="py-3 px-4">Last Incident</th>
                    <th className="py-3 px-4 w-1/4">Recommended Action</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {risks.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{row.asset}</div>
                        <div className="text-xs text-slate-500">{row.department}</div>
                        <div className="text-[10px] text-slate-400">{row.assetId}</div>
                      </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs">
                    <div className="text-xs text-slate-700 leading-relaxed font-medium">
                      {row.reason}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge label={row.risk} tone={row.risk === "critical" ? "critical" : row.risk === "high" ? "high" : "medium"} />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className={`h-full ${row.score > 90 ? "bg-rose-500" : row.score > 75 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${row.score}%` }}></div>
                      </div>
                      <span className="text-xs font-semibold">{row.score}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-xs">
                    {new Date(row.lastIncident).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded inline-block border border-emerald-100">
                      💡 {row.action}
                    </p>
                  </td>
                  {/* Action Buttons */}
                  <td className="py-3 px-4">
                    <div className="flex flex-col gap-2 items-center">
                      <button
                        onClick={() => handleViewDetails(row.assetId, row.asset)}
                        className="w-full whitespace-nowrap rounded border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => router.push(`/admin/maintenance/schedule-service?assetId=${row.assetId}&assetName=${encodeURIComponent(row.asset)}`)}
                        className="w-full whitespace-nowrap rounded bg-[#00133c] px-2 py-1 text-xs font-semibold text-white hover:bg-[#102a63]"
                      >
                        Schedule Service
                      </button>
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

      {/* Asset/AMC Detail Modal */}
      {detailAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div
            ref={detailModalRef}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl animate-in fade-in zoom-in duration-200"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">Asset Detail</p>
                <p className="text-lg font-bold text-slate-900">{detailAsset.asset}</p>
                <p className="text-xs text-slate-400">{detailAsset.assetId}</p>
              </div>
              <button
                onClick={() => setDetailAsset(null)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-slate-700">

              {/* Asset Snapshot */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Asset Value</p>
                  <p className="font-bold text-slate-900">{detailAsset.value ? formatINR(detailAsset.value) : "N/A"}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Location</p>
                  <p className="font-bold text-slate-900">{detailAsset.location || "General"}</p>
                </div>
              </div>

              {/* Quantities / Stats */}
              {detailAsset.stats && (
                <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                  <p className="font-semibold text-indigo-900 mb-2 border-b border-indigo-200 pb-1 flex justify-between">
                    <span>Asset Status</span>
                    <span className="text-xs bg-indigo-200 px-2 py-0.5 rounded text-indigo-800">Total: {detailAsset.stats.total}</span>
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2 rounded shadow-sm">
                      <span className="block text-xl font-bold text-emerald-600">{detailAsset.stats.active}</span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wide">Active</span>
                    </div>
                    <div className="bg-white p-2 rounded shadow-sm">
                      <span className="block text-xl font-bold text-amber-600">{detailAsset.stats.maintenance}</span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wide">Maint.</span>
                    </div>
                    <div className="bg-white p-2 rounded shadow-sm">
                      <span className="block text-xl font-bold text-slate-600">{detailAsset.stats.inStorage}</span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wide">Storage</span>
                    </div>
                  </div>
                </div>
              )}

              {/* AMC Info */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <p className="font-semibold text-slate-900 mb-2 border-b border-slate-200 pb-1">AMC Information</p>
                <div className="grid grid-cols-2 gap-y-2">
                  <p><span className="text-slate-500">Vendor:</span> <br />{detailAsset.vendor}</p>
                  <p><span className="text-slate-500">Contact:</span> <br />{detailAsset.contact || "N/A"}</p>
                  <p><span className="text-slate-500">Start:</span> <br />{detailAsset.start}</p>
                  <p><span className="text-slate-500">End:</span> <br />{detailAsset.end}</p>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between">
                  <div>
                    <span className="text-slate-500">Annual Cost:</span>
                    <p className="font-semibold">{formatINR(detailAsset.cost)}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500">AMC Status:</span>
                    <p className="font-semibold capitalize text-emerald-700">{detailAsset.status}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => router.push(`/admin/maintenance/schedule-service?assetId=${detailAsset.assetId}&assetName=${encodeURIComponent(detailAsset.asset)}`)}
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white shadow hover:bg-[#102a63]"
              >
                Schedule Service Now
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
