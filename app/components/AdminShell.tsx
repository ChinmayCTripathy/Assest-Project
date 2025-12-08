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
  const [role, setRole] = useState<"admin" | "warehouse" | "auditor" | null>(() => {
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("userRole");
      if (stored === "admin" || stored === "warehouse" || stored === "auditor") return stored;
    }
    return null;
  });
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedRole = (sessionStorage.getItem("userRole") as "admin" | "warehouse" | null) || null;
    setRole(storedRole);
    if (!storedRole) {
      router.push("/login");
    }
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setNavOpen(!mobile);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [router]);

  const handleLogout = () => {
    setShowLogout(false);
    router.push("/login");
  };

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 px-3 md:px-6">
      <SidebarAdmin open={navOpen || !isMobile} onLogout={() => setShowLogout(true)} role={role || "admin"} />
      <div className="flex min-h-screen flex-col">
        <TopbarAdmin navOpen={navOpen} onToggleNav={() => isMobile && setNavOpen((v) => !v)} isMobile={isMobile} />
        <main
          className={`flex-1 overflow-y-auto px-4 pb-10 pt-40 transition-all duration-200 sm:px-6 md:px-10 md:pt-24 ${
            !isMobile ? "md:pl-[18.5rem]" : navOpen ? "pl-0" : ""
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
