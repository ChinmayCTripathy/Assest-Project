"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";

export default function ExpiryPredictionPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [cards, setCards] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/expiry-alerts`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setCards(data.cards || []);
        setItems(data.items || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const weekly = useMemo(() => {
    const buckets = [
      { label: "Week 1", critical: 0, high: 0, medium: 0, low: 0 },
      { label: "Week 2", critical: 0, high: 0, medium: 0, low: 0 },
      { label: "Week 3", critical: 0, high: 0, medium: 0, low: 0 },
      { label: "Week 4", critical: 0, high: 0, medium: 0, low: 0 },
    ];
    items.forEach((item) => {
      const days = Number(item.days);
      const severity =
        (item.severity || "").toLowerCase() ||
        (days < 15 ? "critical" : days < 20 ? "high" : days < 30 ? "medium" : "low");
      let idx = 0;
      if (Number.isFinite(days)) {
        if (days <= 7) idx = 0;
        else if (days <= 14) idx = 1;
        else if (days <= 21) idx = 2;
        else idx = 3;
      }
      if (severity === "critical") buckets[idx].critical += 1;
      else if (severity === "high") buckets[idx].high += 1;
      else if (severity === "medium") buckets[idx].medium += 1;
      else buckets[idx].low += 1;
    });
    return buckets;
  }, [items]);

  return (
    <div className="space-y-4">
      <PageHeader title="Expiry Prediction" subtitle="AI-powered expiry risk analysis" backHref="/admin/ai-analytics/insights" />
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{card.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
            <p className="text-sm text-slate-600">Derived from current expiring items</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span>⚠️</span> Weekly Expiry Risk Forecast
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {weekly.map((week) => (
            <div key={week.label} className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="font-semibold text-slate-900">{week.label}</p>
              <div className="space-y-1 text-sm text-slate-700">
                <div className="flex items-center justify-between">
                  <span>Critical</span>
                  <Badge label={String(week.critical)} tone="critical" />
                </div>
                <div className="flex items-center justify-between">
                  <span>High</span>
                  <Badge label={String(week.high)} tone="high" />
                </div>
                <div className="flex items-center justify-between">
                  <span>Medium</span>
                  <Badge label={String(week.medium)} tone="medium" />
                </div>
                <div className="flex items-center justify-between">
                  <span>Low</span>
                  <Badge label={String(week.low)} tone="low" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
