import AdminShell from "@/app/components/AdminShell";
import React from "react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
