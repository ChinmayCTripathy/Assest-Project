"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SidebarAdmin from "./SidebarAdmin";
import TopbarAdmin from "./TopbarAdmin";
import { Card } from "./Card";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [showLogout, setShowLogout] = useState(false);
  const [navOpen, setNavOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [role, setRole] = useState<"admin" | "warehouse" | "auditor">("admin");
  const [authReady, setAuthReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const authKeys = ["userRole", "userLevel", "userEmail", "userDistrict", "userBlock"];
    const syncFromLocal = () => {
      authKeys.forEach((key) => {
        const value = localStorage.getItem(key);
        if (value) sessionStorage.setItem(key, value);
        else sessionStorage.removeItem(key);
      });
    };
    const resolveRole = () => {
      const storedRole = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
      if (storedRole === "admin" || storedRole === "warehouse" || storedRole === "auditor") {
        syncFromLocal();
        setRole(storedRole);
        setAuthReady(true);
        return;
      }
      setAuthReady(false);
      router.push("/login");
    };
    resolveRole();
    const handleStorage = (event: StorageEvent) => {
      if (!event.key || authKeys.includes(event.key) || event.key === "authUpdatedAt") {
        resolveRole();
      }
    };
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setNavOpen(!mobile);
    };
    handleResize();
    window.addEventListener("storage", handleStorage);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("storage", handleStorage);
    };
  }, [router]);

  const handleLogout = () => {
    setShowLogout(false);
    if (typeof window !== "undefined") {
      ["userRole", "userLevel", "userEmail", "userDistrict", "userBlock"].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
      localStorage.setItem("authUpdatedAt", String(Date.now()));
    }
    router.push("/login");
  };

  if (!authReady) return null;

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 px-3 md:px-6">
      <SidebarAdmin open={navOpen || !isMobile} onLogout={() => setShowLogout(true)} role={role} />
      <div className="flex min-h-screen flex-col">
        <TopbarAdmin
          navOpen={navOpen}
          onToggleNav={() => isMobile && setNavOpen((v) => !v)}
          isMobile={isMobile}
          onLogout={() => setShowLogout(true)}
        />
        <main
          className={`flex-1 overflow-y-auto px-4 pb-10 pt-40 transition-all duration-200 sm:px-6 md:px-10 md:pt-24 ${!isMobile ? "md:pl-[18.5rem]" : navOpen ? "pl-0" : ""
            }`}
        >
          {children}
        </main>
      </div>
      {isMobile && navOpen && <div className="fixed inset-0 z-20 bg-slate-900/40 backdrop-blur-sm md:hidden" onClick={() => setNavOpen(false)} />}
      {showLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50">
          <Card className="w-full max-w-md p-6">
            <h3 className="text-xl font-semibold text-slate-900">Confirm Logout</h3>
            <p className="mt-2 text-sm text-slate-600">Are you sure you want to logout?</p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowLogout(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Logout
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
