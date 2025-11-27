"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Shield } from "lucide-react";
import { navGroups } from "./navConfig";

export default function SidebarAdmin({ onLogout }: { onLogout?: () => void }) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggle = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <aside className="flex h-screen w-72 flex-col border-r border-slate-200 bg-white/95 px-3 py-4 shadow-sm">
      <div className="mb-4 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">OS</div>
        <div>
          <p className="text-lg font-semibold text-slate-900">OSMCL</p>
          <p className="text-xs text-slate-500">Asset Management</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto pr-1 text-sm">
        {navGroups.map((group) => {
          const Icon = group.icon;
          const open = openGroups[group.label] ?? true;
          return (
            <div key={group.label} className="rounded-xl">
              <button
                onClick={() => toggle(group.label)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-100 ${open ? "bg-slate-50" : ""}`}
              >
                <span className="flex items-center gap-2">
                  {Icon && <Icon className="h-4 w-4" />}
                  {group.label}
                </span>
                <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <div className="mt-1 space-y-1 pl-5">
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100 ${
                          active ? "bg-orange-50 text-orange-600 font-semibold" : ""
                        }`}
                      >
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="mt-4 space-y-2 border-t border-slate-200 pt-3">
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-rose-600 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </aside>
  );
}
