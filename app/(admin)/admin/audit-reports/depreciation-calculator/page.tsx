"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

export default function DepreciationCalculatorPage() {
  const [cost, setCost] = useState(1000000);
  const [salvage, setSalvage] = useState(100000);
  const [life, setLife] = useState(10);
  const [schedule, setSchedule] = useState<{ year: number; depreciation: number; bookValue: number }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/g, "");

  const calculate = () => {
    setError(null);
    if (!cost || cost <= 0 || !life || life <= 0) {
      setError("Asset Cost and Useful Life are required.");
      return;
    }
    if (salvage < 0 || salvage > cost) {
      setError("Salvage Value must be between 0 and Asset Cost.");
      return;
    }
    const annual = (cost - salvage) / life;
    const rows = Array.from({ length: life }).map((_, idx) => ({
      year: idx + 1,
      depreciation: annual,
      bookValue: cost - annual * (idx + 1),
    }));
    setSchedule(rows);
  };

  const downloadCSV = (headers: string[], rows: any[], filename = "depreciation_schedule.csv") => {
    const csvContent =
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };


  return (
    <div className="space-y-4">
      <PageHeader title="Depreciation Calculator" subtitle="Calculate asset depreciation using various methods" backHref="/admin/audit-reports/generate-report" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-slate-900">Asset Information</h3>
          <div className="mt-3 space-y-3">
            <div>
              <label className="text-sm font-semibold text-slate-800">Asset Cost (₹)</label>
              <input type="number" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Salvage Value (₹)</label>
              <input type="number" value={salvage} onChange={(e) => setSalvage(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Useful Life (Years)</label>
              <input type="number" value={life} onChange={(e) => setLife(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Depreciation Method</label>
              <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option>Straight Line Method</option>
                <option>Diminishing Balance Method</option>
              </select>
            </div>
            <button onClick={calculate} className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Calculate Depreciation</button>
            {error && <p className="text-xs text-rose-600">{error}</p>}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Results</h3>
            <button
              disabled={!schedule}
              onClick={() => {
                if (!schedule) return;
                const headers = ["Year", "Annual Depreciation", "Book Value"];
                const rows = schedule.map((row) => [row.year, row.depreciation, row.bookValue]);
                downloadCSV(headers, rows, "depreciation_schedule.csv");
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export Report
            </button>

          </div>
          {!schedule && (
            <div className="mt-10 flex flex-col items-center text-slate-500">
              <Calculator className="h-12 w-12 text-slate-300" />
              <p className="mt-2 text-sm">Enter asset details and click calculate to see results</p>
            </div>
          )}
          {schedule && (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="px-2 py-2">Year</th>
                    <th className="px-2 py-2">Annual Depreciation</th>
                    <th className="px-2 py-2">Book Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedule.map((row) => (
                    <tr key={row.year} className="text-slate-800">
                      <td className="px-2 py-2">{row.year}</td>
                      <td className="px-2 py-2">₹{row.depreciation.toLocaleString()}</td>
                      <td className="px-2 py-2">₹{row.bookValue.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
