"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string; Icon: () => JSX.Element };

const navItems: NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    Icon: () => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="5" rx="2" />
        <rect x="13" y="10" width="8" height="11" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
      </svg>
    ),
  },
  {
    href: "/assets",
    label: "Assets",
    Icon: () => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 7h16M4 12h16M6 17h12" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/inventory",
    label: "Inventory",
    Icon: () => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
        <path d="M4 7.5 12 12l8-4.5" />
        <path d="M12 12v9" />
      </svg>
    ),
  },
  {
    href: "/reports",
    label: "Reports",
    Icon: () => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M6 18V9m6 9V6m6 12v-7" strokeLinecap="round" />
        <rect x="4" y="4" width="16" height="16" rx="3" />
      </svg>
    ),
  },
  {
    href: "/assistant",
    label: "AI Assistant",
    Icon: () => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3v4m0 10v4" strokeLinecap="round" />
        <path d="M5 12h4m6 0h4" strokeLinecap="round" />
        <circle cx="12" cy="12" r="4" />
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [activeDomain, setActiveDomain] = useState<string>("medical");

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api";
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    fetch(`${base}/settings/dataset-context`, {
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.domain) {
          setActiveDomain(data.domain);
        }
      })
      .catch((err) => console.error("Failed to load dataset context in public sidebar", err));
  }, []);

  const items = useMemo(() => {
    if (activeDomain === "osmcl_v2") {
      // Hide Inventory and AI Assistant on public sidebar
      return navItems
        .filter((item) => item.href !== "/inventory" && item.href !== "/assistant")
        .map((item) => {
          if (item.href === "/assets") {
            return { ...item, label: "Fixed Assets" };
          }
          if (item.href === "/reports") {
            return { ...item, label: "Asset Register Report" };
          }
          return item;
        });
    }
    if (activeDomain === "police") {
      // Keep Inventory visible for police, but apply custom labels
      return navItems.map((item) => {
        if (item.href === "/assets") {
          return { ...item, label: "Fixed Assets" };
        }
        if (item.href === "/reports") {
          return { ...item, label: "Asset Register Report" };
        }
        return item;
      });
    }
    return navItems;
  }, [activeDomain]);

  return (
    <aside className="hidden lg:flex w-64 flex-col border-r border-slate-200 bg-white/80 backdrop-blur">
      <div className="px-6 py-5 text-xl font-semibold text-slate-900">AI-AMS</div>
      <nav className="flex-1 space-y-1 px-3 overflow-y-auto sidebar-scrollbar-light">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 font-medium transition hover:bg-slate-100 ${
                active ? "bg-slate-900 text-white shadow-sm" : "text-slate-700"
              }`}
            >
              <item.Icon />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="px-4 py-4 text-xs text-slate-500">
        Odisha State Medical Corporation Limited
      </div>
    </aside>
  );
}
