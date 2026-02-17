
"use client";

import { useEffect, useState, useMemo } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Loader2, RefreshCcw, Wrench, Filter } from "lucide-react";
import { useRouter } from "next/navigation";

interface MaintenanceSummary {
  criticalCount: number;
  highCount: number;
  avgPredictionAccuracy: string;
  potentialDowntimeSavedHours: number;
}

interface AssetPrediction {
  id: string;
  name: string;
  category: string;
  risk: "Critical" | "High" | "Medium" | "Low";
  probability: number;
  days: number;
  recommendation: string;
  rationale: string;
  confidence: string;
}

interface MaintenanceData {
  summary: MaintenanceSummary;
  assets: AssetPrediction[];
}

export default function MaintenancePredictionPage() {
  const router = useRouter();
  const [base, setBase] = useState(process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api");
  const apiUrl = base.replace(/\/+$/, "");

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MaintenanceData | null>(null);

  // Filters
  const [riskFilter, setRiskFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  const fetchData = async (refresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/maintenance/prediction?refresh=${refresh}`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Content Calculation
  const summary = data?.summary || { criticalCount: 0, highCount: 0, avgPredictionAccuracy: "-", potentialDowntimeSavedHours: 0 };
  const allAssets = data?.assets || [];

  // Derived Data for Filters
  const uniqueCategories = useMemo(() => {
    const cats = new Set(allAssets.map(a => a.category));
    return ["All", ...Array.from(cats)].sort();
  }, [allAssets]);

  const filteredAssets = allAssets.filter(asset => {
    const matchRisk = riskFilter === "All" || asset.risk === riskFilter;
    const matchCat = categoryFilter === "All" || asset.category === categoryFilter;
    return matchRisk && matchCat;
  });

  if (loading && !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <PageHeader title="Maintenance Prediction" subtitle="AI-powered failure prediction" backHref="/admin/ai-analytics/insights" />
        <button
          onClick={() => fetchData(true)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
          Refresh Analysis
        </button>
      </div>

      <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
        <p className="font-semibold mb-1">How Risk is Calculated:</p>
        <ul className="list-disc list-inside space-y-1 text-blue-700">
          <li><strong>Asset Age & AMC Status:</strong> Older assets without active AMC are higher risk.</li>
          <li><strong>Criticality:</strong> Life-saving equipment gets higher priority weighting.</li>
          <li><strong>Usage & Environment:</strong> High workload stress and power stability factors are considered.</li>
          <li><strong>Service History:</strong> Longer gaps since last maintenance increase failure probability.</li>
        </ul>
      </div>



      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4 border-l-4 border-l-rose-500">
          <p className="text-sm font-semibold text-slate-700">Critical At-Risk</p>
          <p className="mt-2 text-2xl font-bold text-rose-600">{summary.criticalCount}</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-orange-500">
          <p className="text-sm font-semibold text-slate-700">High Risk</p>
          <p className="mt-2 text-2xl font-bold text-orange-600">{summary.highCount}</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-blue-500">
          <p className="text-sm font-semibold text-slate-700">Downtime Saved</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">{summary.potentialDowntimeSavedHours} hrs</p>
        </Card>
      </div>

      {/* Filters Toolbar */}
      <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
          <Filter className="h-4 w-4" />
          <span>Filters:</span>
        </div>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="text-sm border-slate-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
        >
          <option value="All">All Risks</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="text-sm border-slate-300 rounded-md shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
        >
          {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>)}
        </select>

        <div className="ml-auto text-xs text-slate-400">
          Showing {filteredAssets.length} of {allAssets.length} assets
        </div>
      </div>

      <div className="space-y-3">
        {filteredAssets.length === 0 ? (
          <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-xl">No assets match the selected filters.</div>
        ) : (
          filteredAssets.map((asset) => (
            <Card key={asset.id} className="p-4">
              <div className="flex flex-col md:flex-row gap-4 justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-semibold text-slate-900">{asset.name}</p>
                    <span className="text-xs text-slate-500 border px-1 rounded bg-slate-50">{asset.category}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{asset.rationale}</p>

                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-700">Failure Probability</span>
                        <span className="font-bold text-slate-900">{asset.probability}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${asset.risk === 'Critical' ? 'bg-rose-500' : asset.risk === 'High' ? 'bg-orange-500' : 'bg-emerald-500'}`}
                          style={{ width: `${asset.probability}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 bg-slate-50 p-2 rounded border border-slate-100 flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">{asset.recommendation}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between min-w-[140px] text-right">
                  <div>
                    <Badge label={asset.risk} tone={asset.risk === "Critical" ? "critical" : asset.risk === "High" ? "high" : asset.risk === "Medium" ? "medium" : "low"} />
                  </div>
                  <div className="my-2">
                    <p className="text-xs text-slate-500">Est. Days to Failure</p>
                    <p className="text-xl font-bold text-slate-900">{asset.days} Days</p>
                  </div>
                  <button
                    className="mt-2 rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    onClick={() => router.push("/admin/maintenance/schedule-service")}
                  >
                    Schedule Service
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
