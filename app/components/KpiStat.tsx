import Link from "next/link";

type Props = {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
  href?: string;
  onClick?: () => void;
};

export default function KpiStat({ label, value, helper, icon, href, onClick, variant = "default" }: Props & { variant?: "default" | "dark" | "orange" }) {
  const baseClasses = "rounded-2xl border px-4 py-3 shadow-sm";

  let colorClasses = "border-slate-200 bg-white";
  let labelColor = "text-slate-500";
  let valueColor = "text-slate-900";

  if (variant === "dark") {
    // Glossy Dark Blue (Lighter): Top #2563eb (Blue 600) -> Bottom #1e3a8a (Blue 900)
    colorClasses = "bg-gradient-to-b from-[#2563eb] to-[#1e3a8a] text-white border-t border-white/20 shadow-lg shadow-blue-900/20";
    labelColor = "text-blue-50";
    valueColor = "text-white drop-shadow-sm";
  } else if (variant === "orange") {
    // Glossy Orange (Lighter): Top #fdba74 (Orange 300) -> Bottom #f97316 (Orange 500)
    colorClasses = "bg-gradient-to-b from-[#fdba74] to-[#f97316] text-white border-t border-white/30 shadow-lg shadow-orange-900/20";
    labelColor = "text-orange-50";
    valueColor = "text-white drop-shadow-sm";
  }

  const content = (
    <div
      className={`${baseClasses} ${colorClasses} ${href || onClick ? "cursor-pointer" : ""} relative overflow-hidden`}
      onClick={onClick}
    >
      {/* Gloss shine effect */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-white/40"></div>
      <div className="flex items-center justify-between">
        <p className={`text-sm font-medium ${labelColor}`}>{label}</p>
        {icon && <span className={variant === 'default' ? "text-slate-400" : "text-white/70"}>{icon}</span>}
      </div>
      <p className={`mt-1 text-2xl font-semibold ${valueColor}`}>{value}</p>
      {helper && <p className={`text-xs ${variant === 'default' ? "text-emerald-600" : "text-emerald-200"}`}>{helper}</p>}
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
