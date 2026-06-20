"use client";

import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Bell, Menu, X, ChevronDown, LogOut, Settings, Bot } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import assetLogo from "./asset_logo.jpeg";

import PatientLoadUploadModal from "./PatientLoadUploadModal";
import { UploadCloud } from "lucide-react";

// ... existing code ...

export default function TopbarAdmin({
  navOpen,
  onToggleNav,
  isMobile = false,
  onLogout
}: {
  navOpen: boolean;
  onToggleNav: () => void;
  isMobile?: boolean;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState("Admin User");
  const [userRoleLabel, setUserRoleLabel] = useState("Admin");
  const [userEmail, setUserEmail] = useState("user@osmcl.com");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notifications, setNotifications] = useState<{ timestamp: string; action: string; details: string; type?: string; href?: string }[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<{ timestamp: string; action: string; details: string; type?: string; href?: string } | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
    const name = sessionStorage.getItem("userName") || localStorage.getItem("userName");
    const roleLabel = sessionStorage.getItem("userDisplayName") || localStorage.getItem("userDisplayName") || "Admin User";

    if (name) setUserName(name);
    if (roleLabel) setUserRoleLabel(roleLabel);
    if (email) setUserEmail(email);
  }, []);

  const initials = userName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Check Patient Load Status
  useEffect(() => {
    const checkPatientLoad = async () => {
      const now = new Date();
      const month = now.toLocaleString('default', { month: 'long' });
      const year = now.getFullYear();

      try {
        const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
        const res = await fetch(`${base}/patient-load/status?month=${month}&year=${year}`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "Authorization": `Bearer ${localStorage.getItem("token")}`,
          },
        });
        if (res.ok) {
          const { missing } = await res.json();
          if (missing) {
            setNotifications(prev => {
              // Avoid duplicates
              if (prev.some(n => n.action === "Data Missing")) return prev;
              return [{
                timestamp: new Date().toISOString(),
                action: "Data Missing",
                details: `Patient Load Data missing for ${month} ${year}. Upload now to ensure accurate forecasting.`,
                type: "patient_load_missing"
              }, ...prev];
            });
          }
        }
      } catch (e) {
        console.error("Failed to check patient load status", e);
      }
    };
    checkPatientLoad();
  }, []);

  // Check AI Analytics Notifications on mount
  useEffect(() => {
    const checkAiNotifications = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
        const res = await fetch(`${base}/analytics/notification-summary`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "Authorization": `Bearer ${token}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setNotifications(prev => {
              const nonAi = prev.filter(n => !['amc_expiry', 'maintenance_prediction', 'demand_forecast', 'inventory_expiry'].includes(n.type || ''));
              return [...data, ...nonAi];
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch AI notifications:", err);
      }
    };
    checkAiNotifications();
  }, []);

  useEffect(() => {
    if (!showNotifications) return;
    const load = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
        const res = await fetch(`${base}/audit/log`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "Authorization": `Bearer ${token}`,
          },
        });
        if (!res.ok) throw new Error("Failed to load notifications");
        const data = await res.json();

        // Merge audit logs with existing special/AI notifications
        setNotifications(prev => {
          const specialNotes = prev.filter(n => ['patient_load_missing', 'amc_expiry', 'maintenance_prediction', 'demand_forecast', 'inventory_expiry'].includes(n.type || ''));
          return [...specialNotes, ...((data || []).slice(0, 5))];
        });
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
    if (!showNotifications && !showUserMenu) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications, showUserMenu]);

  const handleNotificationClick = (n: any) => {
    if (n.type === "patient_load_missing") {
      setShowUploadModal(true);
      setShowNotifications(false);
    } else if (n.href) {
      router.push(n.href);
      setShowNotifications(false);
    } else {
      setSelectedNotification(n);
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 flex min-h-[72px] flex-col items-start gap-2 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:flex-row md:items-center md:justify-between md:gap-3 md:px-6">
        {/* ... existing header content ... */}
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
            <span className="text-xl font-semibold text-[#FF9933]">AI-AMS</span>
          </div>

          {/* Mobile Notification Bell */}
          <div className="ml-auto flex items-center md:hidden">
            {/* Same logic as desktop, reusing components ideally, but inline here */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications((v) => !v)}
                className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-500 hover:text-brand-600"
              >
                <Bell className="h-5 w-5" />
                {notifications.some(n => ['patient_load_missing', 'amc_expiry', 'maintenance_prediction', 'demand_forecast', 'inventory_expiry'].includes(n.type || '')) && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>}
              </button>
              {/* Mobile dropdown content same as desktop... omitted for brevity in replace, but will try to keep structure */}
              {showNotifications && (
                <div ref={dropdownRef} className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 md:w-[420px] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                  {/* ... header ... */}
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">Notifications</p>
                    <button onClick={() => setShowNotifications(false)} className="text-xs font-semibold text-slate-500 hover:text-slate-700">Close</button>
                  </div>
                  {notifications.length === 0 ? <p className="text-xs text-slate-500">No recent activity.</p> : (
                    <ul className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                      {notifications.map((n, i) => {
                        const isPatientLoad = n.type === 'patient_load_missing';
                        const isAi = ['amc_expiry', 'maintenance_prediction', 'demand_forecast', 'inventory_expiry'].includes(n.type || '');
                        const bgClass = isPatientLoad
                          ? 'bg-rose-50 border border-rose-100 text-rose-700'
                          : isAi
                          ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 font-medium'
                          : 'bg-slate-50 text-slate-700';

                        return (
                          <li
                            key={`${n.timestamp}-${n.action}-${i}`}
                            className={`rounded-lg px-3 py-2 text-xs hover:bg-slate-100 cursor-pointer ${bgClass}`}
                            onClick={() => handleNotificationClick(n)}
                          >
                            <div className="flex items-center gap-2">
                              {isPatientLoad && <UploadCloud size={14} className="text-rose-600" />}
                              {isAi && <Bot size={14} className="text-indigo-600 animate-bounce" />}
                              <p className={`font-semibold ${isPatientLoad ? 'text-rose-700' : isAi ? 'text-indigo-800' : 'text-slate-800'}`}>{n.action}</p>
                            </div>
                            <p className="line-clamp-2 mt-1">{n.details}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{new Date(n.timestamp).toLocaleString()}</p>
                            {isPatientLoad && <span className="text-[10px] font-bold text-blue-600 mt-1 block">Click to Upload</span>}
                            {isAi && n.href && <span className="text-[10px] font-bold text-indigo-600 mt-1 block">Click to View Analytics</span>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-start gap-2 md:w-auto md:flex-row md:items-center md:justify-end md:gap-3">
          {/* Desktop Notification Bell */}
          <div className="relative hidden md:block">
            <button
              onClick={() => setShowNotifications((v) => !v)}
              className="relative rounded-full border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:border-brand-500 hover:text-brand-600"
            >
              <Bell className="h-5 w-5" />
              {notifications.some(n => ['patient_load_missing', 'amc_expiry', 'maintenance_prediction', 'demand_forecast', 'inventory_expiry'].includes(n.type || '')) && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>}
            </button>

            {showNotifications && (
              <div
                ref={dropdownRef}
                className="absolute right-0 mt-2 w-96 md:w-[440px] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50"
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
                  <ul className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                    {notifications.map((n, i) => {
                      const isPatientLoad = n.type === 'patient_load_missing';
                      const isAi = ['amc_expiry', 'maintenance_prediction', 'demand_forecast', 'inventory_expiry'].includes(n.type || '');
                      const bgClass = isPatientLoad
                        ? 'bg-rose-50 border border-rose-100 text-rose-700'
                        : isAi
                        ? 'bg-indigo-50 border border-indigo-100 text-indigo-700 font-medium'
                        : 'bg-slate-50 text-slate-700';

                      return (
                        <li
                          key={`${n.timestamp}-${n.action}-${i}`}
                          className={`rounded-lg px-3 py-2 text-xs hover:bg-slate-100 cursor-pointer ${bgClass}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <div className="flex items-center gap-2">
                            {isPatientLoad && <UploadCloud size={14} className="text-rose-600" />}
                            {isAi && <Bot size={14} className="text-indigo-600 animate-bounce" />}
                            <p className={`font-semibold ${isPatientLoad ? 'text-rose-700' : isAi ? 'text-indigo-800' : 'text-slate-800'}`}>{n.action}</p>
                          </div>
                          <p className="line-clamp-2 mt-1">{n.details}</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {new Date(n.timestamp).toLocaleString()}
                          </p>
                          {isPatientLoad && <span className="text-[10px] font-bold text-blue-600 mt-1 block">Click to Upload</span>}
                          {isAi && n.href && <span className="text-[10px] font-bold text-indigo-600 mt-1 block">Click to View Analytics</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* User Profile Dropdown ... unchanged ... */}
          <div className="relative w-full md:w-auto" ref={userMenuRef}>
            {/* ... existing user menu ... */}
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex w-full md:w-auto items-center gap-3 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm hover:bg-slate-50 transition-colors text-left"
            >
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-900 text-white font-medium">{initials}</div>
              <div className="min-w-0 leading-tight flex-1 flex flex-col text-left">
                <p className="truncate text-sm font-bold text-slate-900">{userName}</p>
                <p className="truncate text-xs font-semibold text-indigo-600">{userRoleLabel}</p>
                <p className="truncate text-[10px] text-slate-500">{userEmail}</p>
              </div>
              <ChevronDown className={`ml-2 h-4 w-4 text-slate-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-xl z-50">
                <Link
                  href="/admin/settings/profile-settings"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Settings className="h-4 w-4" />
                  Profile Settings
                </Link>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out
                </button>
              </div>
            )}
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
                    {/* Handle type specific details */}
                    <span className="font-semibold">Source:</span> {selectedNotification.type ? 'System Alert' : 'Audit Log'}
                  </p>
                  <p>
                    <span className="font-semibold">Action Type:</span> {selectedNotification.action}
                  </p>
                </div>
              </div>
            </div>,
            document.body
          )}
        <PatientLoadUploadModal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          onUploadSuccess={() => {
            // Clear notification or fetch new status?
            setNotifications(prev => prev.filter(n => n.type !== 'patient_load_missing'));
            // Trigger confetti or toast?
          }}
        />
      </header>
    </>
  );
}
