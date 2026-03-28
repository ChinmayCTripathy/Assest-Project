const statusColor: Record<string, string> = {
  "In Use": "bg-emerald-100 text-emerald-700",
  "In Storage": "bg-slate-100 text-slate-700",
  "Under Maintenance": "bg-amber-100 text-amber-700",
  Condemned: "bg-rose-100 text-rose-700",
};

export default function StatusPill({ status }: { status: string }) {
  const color = statusColor[status] || "bg-slate-100 text-slate-700";
  return <span className={`badge ${color}`}>{status}</span>;
}
