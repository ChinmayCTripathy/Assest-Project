import Link from "next/link";

type Props = {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
  href?: string;
  onClick?: () => void;
};

export default function KpiStat({ label, value, helper, icon, href, onClick }: Props) {
  const content = (
    <div
      className={`rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm ${href || onClick ? "cursor-pointer transition hover:-translate-y-0.5" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {helper && <p className="text-xs text-emerald-600">{helper}</p>}
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
