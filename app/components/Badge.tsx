import React from "react";

const variants: Record<string, string> = {
  critical: "bg-rose-50 text-rose-700 border border-rose-100",
  high: "bg-amber-50 text-amber-700 border border-amber-100",
  medium: "bg-blue-50 text-blue-700 border border-blue-100",
  low: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  active: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  expired: "bg-rose-50 text-rose-700 border border-rose-100",
  expiring: "bg-amber-50 text-amber-700 border border-amber-100",
  investigating: "bg-amber-50 text-amber-700 border border-amber-100",
  resolved: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  "high priority": "bg-rose-50 text-rose-700 border border-rose-100",
  "medium priority": "bg-amber-50 text-amber-700 border border-amber-100",
  success: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  info: "bg-blue-50 text-blue-700 border border-blue-100",
  warning: "bg-amber-50 text-amber-700 border border-amber-100",
  danger: "bg-rose-50 text-rose-700 border border-rose-100",
  neutral: "bg-slate-100 text-slate-700 border border-slate-200",
};

export function Badge({ label, tone = "low" }: { label: string; tone?: string }) {
  const style = variants[tone] || "bg-slate-100 text-slate-700";
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${style}`}>{label}</span>;
}
