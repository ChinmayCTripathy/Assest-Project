"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut } from "lucide-react";
import { navGroups } from "./navConfig";

export default function SidebarAdmin({ open = true, onLogout, role = "admin" }: { open?: boolean; onLogout?: () => void; role?: "admin" | "warehouse" }) {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggle = (label: string) => {
    setOpenGroups((prev) => {
      const current = prev[label];
      const next = current === undefined ? false : !current;
      return { ...prev, [label]: next };
    });
  };

  return (
    <aside
      className={`fixed left-0 top-[72px] z-30 flex h-[calc(100vh-72px)] w-64 flex-col bg-[#00133c] px-3 py-6 shadow-xl transition-transform duration-200 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <nav
        className="mt-2 flex-1 space-y-2 overflow-y-auto pr-2 text-sm"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#4b5563 #00133c" }}
      >
        {navGroups
          .filter((group) => {
            if (role === "warehouse" && ["AI Analytics", "Maintenance", "Audit & Reports"].includes(group.label)) return false;
            return true;
          })
          .map((group) => {
          const Icon = group.icon;
          const isLinkGroup = !!group.href;
          const groupOpen = openGroups[group.label] ?? true;
          const items =
            role === "warehouse"
              ? group.items.filter((item) => {
                  if (["/admin/movement-history"].includes(item.href)) return false;
                  if (["/admin/inventory/low-stock-alerts", "/admin/inventory/overstock-alerts"].includes(item.href)) return false;
                  if (["/admin/settings/user-management"].includes(item.href)) return false;
                  return true;
                })
              : group.items;
          const label = role === "warehouse" && group.label === "Settings" ? "Profile" : group.label;
          const displayItems = role === "warehouse" && group.label === "Settings" ? items.filter((i) => i.href === "/admin/settings/profile-settings") : items;

          return (
            <div key={group.label} className="rounded-xl">
              {isLinkGroup ? (
                <Link
                  href={group.href as string}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10"
                >
                  <span className="flex items-center gap-2">
                    {Icon && <Icon className="h-4 w-4" />}
                    {label}
                  </span>
                </Link>
              ) : (
                <>
                  <button
                    onClick={() => toggle(group.label)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10 ${
                      groupOpen ? "bg-white/10" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {Icon && <Icon className="h-4 w-4" />}
                      {label}
                    </span>
                    <ChevronDown className={`h-4 w-4 transition ${groupOpen ? "rotate-180" : ""}`} />
                  </button>
                  {groupOpen && displayItems.length > 0 && (
                    <div className="mt-1 space-y-1 pl-5">
                      {displayItems.map((item) => {
                        const active = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center justify-between rounded-lg px-2 py-2 text-sm text-slate-200 hover:bg-white/10 ${
                              active ? "bg-[#FF9933] text-[#00133c] font-semibold shadow-sm" : ""
                            }`}
                          >
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </nav>
      <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-sm">
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-slate-100 hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </aside>
  );
}
