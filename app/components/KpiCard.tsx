export default function KpiCard({ label, value, subtext }: { label: string; value: string | number; subtext?: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      {subtext && <p className="mt-1 text-xs text-slate-500">{subtext}</p>}
    </div>
  );
}
