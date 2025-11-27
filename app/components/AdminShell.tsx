"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SidebarAdmin from "./SidebarAdmin";
import TopbarAdmin from "./TopbarAdmin";
import { Card } from "./Card";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [showLogout, setShowLogout] = useState(false);
  const router = useRouter();

  const handleLogout = () => {
    setShowLogout(false);
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <SidebarAdmin onLogout={() => setShowLogout(true)} />
      <div className="flex min-h-screen flex-1 flex-col">
        <TopbarAdmin />
        <main className="flex-1 overflow-y-auto px-6 pb-10 pt-6">{children}</main>
      </div>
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
