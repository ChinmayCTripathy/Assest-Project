
"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Loader2, RefreshCcw, ShieldCheck } from "lucide-react";

interface Alert {
  id: string;
  title: string;
  description: string;
  severity: "High" | "Medium" | "Low";
  status: "Investigating" | "Resolved" | "Ignored";
  detectedAt: string;
  tags: string[];
}

interface KPI {
  activeAlerts: number;
  resolvedMonth: number;
  accuracy: string;
  preventedValue: string;
}

export default function FraudDetectionPage() {
  const [base, setBase] = useState(process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api");
  // Ensure base URL doesn't end with slash to avoid double slashes
  const apiUrl = base.replace(/\/+$/, "");

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ kpis: KPI; alerts: Alert[]; rules: any[] } | null>(null);
  const [selected, setSelected] = useState<Alert | null>(null);
  const [resolving, setResolving] = useState(false);

  const fetchData = async (refresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/analytics/fraud?refresh=${refresh}`, {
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

  const handleResolve = async (alert: Alert) => {
    setResolving(true);
    try {
      await fetch(`${apiUrl}/analytics/fraud/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ id: alert.id, status: "Resolved" }),
      });
      // Optimistic update
      if (data) {
        setData({
          ...data,
          alerts: data.alerts.map((a) => (a.id === alert.id ? { ...a, status: "Resolved" } : a)),
        });
      }
      setSelected(null);
    } catch (err) {
      console.error(err);
    } finally {
      setResolving(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  const kpis = data?.kpis || { activeAlerts: 0, resolvedMonth: 0, accuracy: "-", preventedValue: "-" };
  const alerts = data?.alerts || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <PageHeader title="Fraud Detection" subtitle="AI-powered anomaly and fraud detection system" backHref="/admin/ai-analytics/insights" />
        <button
          onClick={() => fetchData(true)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
          Refresh Analysis
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm font-semibold text-slate-700">Active Alerts</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{kpis.activeAlerts}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-semibold text-slate-700">Resolved (Month)</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{kpis.resolvedMonth}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-semibold text-slate-700">AI Accuracy</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{kpis.accuracy}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-semibold text-slate-700">Fraud Prevented</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{kpis.preventedValue}</p>
        </Card>
      </div>

      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
            <ShieldCheck className="mx-auto h-12 w-12 text-emerald-400 mb-2" />
            No anomalies detected at this time.
          </div>
        ) : (
          alerts.map((alert) => (
            <Card key={alert.id} className={`border-2 p-4 ${alert.status === 'Resolved' ? 'border-slate-100 bg-slate-50 opacity-75' : 'border-rose-100 bg-rose-50'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-semibold text-slate-900">{alert.title}</p>
                    {alert.tags?.map(tag => <span key={tag} className="text-[10px] bg-white border border-slate-200 px-2 rounded-full uppercase text-slate-500">{tag}</span>)}
                  </div>
                  <p className="text-sm text-slate-700">{alert.description}</p>
                  <p className="text-xs text-slate-500 mt-1">Detected: {new Date(alert.detectedAt).toLocaleString()}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge label={alert.status} tone={alert.status === "Resolved" ? "success" : "critical"} />
                  <Badge label={`${alert.severity} priority`} tone={alert.severity === "High" ? "critical" : "medium"} />
                  {alert.status !== "Resolved" && (
                    <button
                      onClick={() => setSelected(alert)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-white"
                    >
                      Investigate
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">Investigation Details</p>
                <p className="text-lg font-semibold text-slate-900">{selected.title}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p className="rounded-lg bg-orange-50 p-3 text-slate-800 border border-orange-100">
                <span className="font-semibold block mb-1 text-orange-800">AI Analysis:</span>
                {selected.description}. <br />
                This pattern was flagged based on deviation from historical norms and Odisha-specific operational context.
              </p>
              <div className="mt-4">
                <h4 className="font-semibold text-slate-900 mb-2">Recommended Actions:</h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Verify physical inventory count vs system logs.</li>
                  <li>Check movement authorization for {selected.detectedAt}.</li>
                  <li>Contact supervising officer for confirmation.</li>
                </ul>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                disabled={resolving}
                onClick={() => handleResolve(selected)}
                className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-70"
              >
                {resolving ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                Mark as Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
