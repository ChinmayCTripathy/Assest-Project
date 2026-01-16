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
    // "Dark" (Blue) Variant - Outline Style
    // Border matches the primary blue, Text is darker for contrast
    colorClasses = "bg-white border-2 border-blue-600 text-blue-900 shadow-sm hover:bg-blue-50 transition-colors";
    labelColor = "text-blue-700 font-semibold";
    valueColor = "text-blue-900";
  } else if (variant === "orange") {
    // "Orange" Variant - Outline Style
    colorClasses = "bg-white border-2 border-orange-500 text-orange-900 shadow-sm hover:bg-orange-50 transition-colors";
    labelColor = "text-orange-700 font-semibold";
    valueColor = "text-orange-900";
  }

  const content = (
    <div
      className={`${baseClasses} ${colorClasses} ${href || onClick ? "cursor-pointer" : ""} relative overflow-hidden`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <p className={`text-sm ${labelColor}`}>{label}</p>
        {icon && <span className={variant === 'default' ? "text-slate-400" : "text-current opacity-70"}>{icon}</span>}
      </div>
      <p className={`mt-1 text-2xl font-bold ${valueColor}`}>{value}</p>
      {helper && <p className={`text-xs ${variant === 'default' ? "text-emerald-600" : "text-emerald-700"}`}>{helper}</p>}
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
