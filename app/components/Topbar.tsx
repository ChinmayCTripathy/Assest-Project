import Link from "next/link";

export default function Topbar({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white/70 px-4 py-4 backdrop-blur">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">AI-Enabled Asset Management System</p>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="https://www.osmcl.nic.in/"
          className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 lg:inline"
          target="_blank"
          rel="noreferrer"
        >
          OSMCL Portal
        </Link>
        <div className="flex items-center gap-3 rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
          User Name
        </div>
      </div>
    </header>
  );
}
