"use client";

import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Bell, Menu, X } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import assetLogo from "./asset_logo.jpeg";

export default function TopbarAdmin({ navOpen, onToggleNav, isMobile = false }: { navOpen: boolean; onToggleNav: () => void; isMobile?: boolean }) {
  const pathname = usePathname();
  const [userLabel, setUserLabel] = useState("Admin User");
  const [userEmail, setUserEmail] = useState("user@osmcl.com");
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<{ timestamp: string; action: string; details: string }[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<{ timestamp: string; action: string; details: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const role = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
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

  useEffect(() => {
    if (!showNotifications) return;
    const load = async () => {
      try {
        const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
        const res = await fetch(`${base}/audit/log`, { headers: { "ngrok-skip-browser-warning": "true" } });
        if (!res.ok) throw new Error("Failed to load notifications");
        const data = await res.json();
        setNotifications((data || []).slice(0, 5));
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, [showNotifications]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Only add listener if dropdown is open
    if (!showNotifications) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    // Add listener
    document.addEventListener('mousedown', handleClickOutside);

    // Cleanup listener on unmount or when dropdown closes
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 flex min-h-[72px] flex-col items-start gap-2 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:flex-row md:items-center md:justify-between md:gap-3 md:px-6">
      <div className="flex min-w-0 w-full items-center gap-3 pl-1 md:w-auto md:pl-0">
        <button
          onClick={onToggleNav}
          aria-label={navOpen ? "Close navigation" : "Open navigation"}
          className={`flex h-10 w-10 flex-none items-center justify-center rounded-md border-2 border-slate-300 bg-white text-slate-700 shadow-sm hover:border-brand-500 md:hidden`}
        >
          {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <div className="flex flex-none items-center gap-2">
          <Image src={assetLogo} alt="OSMCL Logo" className="h-12 w-12 rounded-lg object-contain" />
          <span className="text-xl font-semibold text-[#FF9933]">OSMCL</span>
        </div>
        <div className="ml-auto flex items-center md:hidden">
          <div className="relative">
            <button
              onClick={() => setShowNotifications((v) => !v)}
              className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-500 hover:text-brand-600"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500"></span>
            </button>
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">Notifications</p>
                  <button onClick={() => setShowNotifications(false)} className="text-xs font-semibold text-slate-500 hover:text-slate-700">
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500">No recent activity.</p>
                ) : (
                  <ul className="space-y-2">
                    {notifications.map((n, i) => (
                      <li
                        key={`${n.timestamp}-${n.action}-${i}`}
                        className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                        onClick={() => setSelectedNotification(n)}
                      >
                        <p className="font-semibold text-slate-800">{n.action}</p>
                        <p className="line-clamp-2">{n.details}</p>
                        <p className="text-[10px] text-slate-500">{new Date(n.timestamp).toLocaleString()}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex w-full flex-col items-start gap-2 md:w-auto md:flex-row md:items-center md:justify-end md:gap-3">
        <div className="relative hidden md:block">
          <button
            onClick={() => setShowNotifications((v) => !v)}
            className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-500 hover:text-brand-600"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500"></span>
          </button>
          {showNotifications && (
            <div
              ref={dropdownRef}
              className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50"
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">Notifications</p>
                <button
                  onClick={() => setShowNotifications(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                >
                  Close
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500">No recent activity.</p>
              ) : (
                <ul className="space-y-2">
                  {notifications.map((n, i) => (
                    <li
                      key={`${n.timestamp}-${n.action}-${i}`}
                      className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                      onClick={() => setSelectedNotification(n)}
                    >
                      <p className="font-semibold text-slate-800">{n.action}</p>
                      <p className="line-clamp-2">{n.details}</p>
                      <p className="text-[10px] text-slate-500">
                        {new Date(n.timestamp).toLocaleString()}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="flex min-w-0 w-full items-center gap-3 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm md:w-auto">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-900 text-white">{initials}</div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-slate-900">{userLabel}</p>
            <p className="truncate text-xs text-slate-500">{userEmail}</p>
            <p className="sr-only">{pathname}</p>
          </div>
        </div>
      </div>
      {mounted &&
        selectedNotification &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center px-4"
            onClick={() => setSelectedNotification(null)}
          >
            <div className="absolute inset-0 z-0 bg-black/10 pointer-events-none" aria-hidden="true" />
            <div
              className="relative z-10 w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{selectedNotification.action}</p>
                  <p className="text-xs text-slate-500">{new Date(selectedNotification.timestamp).toLocaleString()}</p>
                </div>
                <button className="text-sm text-slate-600" onClick={() => setSelectedNotification(null)}>
                  Close
                </button>
              </div>
              <div className="mt-3 space-y-2 text-sm text-slate-700">
                <p>
                  <span className="font-semibold">Summary:</span> {selectedNotification.details}
                </p>
                <p>
                  <span className="font-semibold">Source:</span> Audit Log
                </p>
                <p>
                  <span className="font-semibold">Reference ID:</span>{" "}
                  {(selectedNotification.details || "").match(/(RPT-[0-9]+)/)?.[0] || "N/A"}
                </p>
                <p>
                  <span className="font-semibold">Action Type:</span> {selectedNotification.action}
                </p>
                <p className="text-xs text-slate-500">
                  Tip: View the full audit entry under Audit Log for more context.
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
