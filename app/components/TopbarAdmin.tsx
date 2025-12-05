"use client";

import { useEffect, useState } from "react";
import { Bell, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";

export default function TopbarAdmin({ navOpen, onToggleNav, isMobile = false }: { navOpen: boolean; onToggleNav: () => void; isMobile?: boolean }) {
  const pathname = usePathname();
  const [userLabel, setUserLabel] = useState("Admin User");
  const [userEmail, setUserEmail] = useState("user@osmcl.com");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const role = sessionStorage.getItem("userRole");
    const email = sessionStorage.getItem("userEmail");
    if (role === "warehouse") setUserLabel("Warehouse User");
    else if (role === "auditor") setUserLabel("Auditor User");
    else setUserLabel("Admin User");
    if (email) setUserEmail(email);
  }, []);

  const initials = userLabel
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="fixed top-0 left-0 right-0 z-40 flex min-h-[72px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:px-6">
      <div className="flex items-center gap-3 pl-1 md:pl-0">
        <button
          onClick={onToggleNav}
          aria-label={navOpen ? "Close navigation" : "Open navigation"}
          className={`flex h-10 w-10 aspect-square items-center justify-center rounded-md border-2 border-slate-300 bg-white text-slate-700 shadow-sm hover:border-brand-500 ${
            isMobile ? "" : "hidden md:hidden"
          }`}
        >
          {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00133c] text-sm font-semibold text-white">OS</div>
          <span className="text-base font-semibold text-[#FF9933]">OSMCL</span>
        </div>
      </div>
      <div className="flex items-center gap-4 pl-4">
        <button className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-500 hover:text-brand-600">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500"></span>
        </button>
        <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white">{initials}</div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{userLabel}</p>
            <p className="text-xs text-slate-500">{userEmail}</p>
            <p className="sr-only">{pathname}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
