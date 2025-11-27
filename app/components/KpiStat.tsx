export default function KpiStat({ label, value, helper, icon }: { label: string; value: string | number; helper?: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {helper && <p className="text-xs text-emerald-600">{helper}</p>}
    </div>
  );
}
