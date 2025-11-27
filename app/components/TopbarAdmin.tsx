"use client";

import { Bell, Search } from "lucide-react";
import { usePathname } from "next/navigation";

export default function TopbarAdmin() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
      <div className="relative w-full max-w-2xl">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          className="w-full rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm focus:border-brand-500 focus:outline-none"
          placeholder="Search assets, inventory, reports..."
          defaultValue=""
        />
      </div>
      <div className="flex items-center gap-4 pl-4">
        <button className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-500 hover:text-brand-600">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500"></span>
        </button>
        <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white">A</div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Admin User</p>
            <p className="text-xs text-slate-500">user@osmcl.com</p>
            <p className="sr-only">{pathname}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
