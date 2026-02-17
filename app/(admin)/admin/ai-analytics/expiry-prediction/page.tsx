
"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Loader2, RefreshCcw, TrendingDown } from "lucide-react";

interface WeeklyForecast {
  week: string;
  label: string;
  count: number;
  value: string;
}

interface ExpiryItem {
  id: string;
  name: string;
  risk: "Critical" | "High" | "Medium" | "Low";
  batchInfo: string;
  action: string;
  confidence: string;
}

interface ExpiryData {
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  weeklyForecast: WeeklyForecast[];
  items: ExpiryItem[];
}

export default function ExpiryPredictionPage() {
  const [base, setBase] = useState(process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api");
  // Ensure base URL doesn't end with slash
  const apiUrl = base.replace(/\/+$/, "");

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ExpiryData | null>(null);

  const fetchData = async (refresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/expiry/prediction?refresh=${refresh}`, {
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

  if (loading && !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  const summary = data?.summary || { critical: 0, high: 0, medium: 0, low: 0 };
  const weeklyForecast = data?.weeklyForecast || [];
  const items = data?.items || [];

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <PageHeader title="Expiry Prediction" subtitle="AI-driven batch expiry risk analysis" backHref="/admin/ai-analytics/insights" />
        <button
          onClick={() => fetchData(true)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
          Refresh Analysis
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4 border-l-4 border-l-rose-500">
          <p className="text-sm font-semibold text-slate-700">Critical Risk</p>
          <p className="mt-2 text-2xl font-bold text-rose-600">{summary.critical} Items</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-orange-500">
          <p className="text-sm font-semibold text-slate-700">High Risk</p>
          <p className="mt-2 text-2xl font-bold text-orange-600">{summary.high} Items</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-amber-500">
          <p className="text-sm font-semibold text-slate-700">Medium Risk</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{summary.medium} Items</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-emerald-500">
          <p className="text-sm font-semibold text-slate-700">Low Risk</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{summary.low} Items</p>
        </Card>
      </div>

      {/* Weekly Forecast Blocks */}
      <div>
        <h3 className="text-lg font-semibold text-slate-800 mb-3">4-Week Expiry Forecast</h3>
        <div className="grid gap-4 md:grid-cols-4">
          {weeklyForecast.map((w, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">{w.week}</span>
                <TrendingDown className="h-4 w-4 text-rose-400" />
              </div>
              <p className="text-lg font-bold text-slate-800">{w.count} Items</p>
              <p className="text-xs text-slate-500 mt-1">Est. Value Loss: <span className="font-semibold text-slate-700">{w.value}</span></p>
            </div>
          ))}
        </div>
      </div>

      {/* Item List */}
      <div>
        <h3 className="text-lg font-semibold text-slate-800 mb-3">Detailed Risk Assessment</h3>
        <div className="space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-xl">No critical items found in this batch.</div>
          ) : (items.map((item) => (
            <Card key={item.id} className={`p-4 border-l-4 ${item.risk === 'Critical' ? 'border-l-rose-500' :
              item.risk === 'High' ? 'border-l-orange-500' :
                item.risk === 'Medium' ? 'border-l-amber-500' : 'border-l-emerald-500'
              }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-slate-900">{item.name}</h4>
                    <Badge label={item.risk} tone={item.risk === 'Critical' ? 'critical' : item.risk === 'High' ? 'high' : item.risk === 'Medium' ? 'medium' : 'low'} />
                  </div>
                  <p className="text-sm text-slate-600 font-medium">{item.batchInfo}</p>
                  <p className="mt-2 text-sm text-slate-500 bg-slate-50 p-2 rounded border border-slate-100 italic">
                    "{item.action}"
                  </p>
                </div>
                <div className="flex flex-col items-end min-w-[100px]">
                  <span className="text-xs text-slate-400 uppercase font-bold">Confidence</span>
                  <span className="text-lg font-bold text-emerald-600">{item.confidence}</span>
                </div>
              </div>
            </Card>
          )))}
        </div>
      </div>
    </div>
  );
}
