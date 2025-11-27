"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { users } from "@/lib/mockData/users";
import { Badge } from "@/app/components/Badge";

export default function UserManagementPage() {
  const [editing, setEditing] = useState<string | null>(null);

  const stats = [
    { label: "Total Users", value: 5 },
    { label: "Active Users", value: 4 },
    { label: "Admins", value: 1 },
    { label: "Inactive", value: 1 },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="User Management" subtitle="Manage system users and access permissions" backHref="/admin/dashboard" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{s.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{s.value}</p>
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">All Users</h3>
          <button className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white">+ Add New User</button>
        </div>
        <div className="mt-3 space-y-3">
          {users.map((user) => (
            <div key={user.email} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white">{user.name.split(" ").map((n) => n[0]).join("")}</div>
                <div>
                  <p className="font-semibold text-slate-900">{user.name}</p>
                  <p className="text-sm text-slate-600">{user.email}</p>
                  <p className="text-xs text-slate-500">{user.department} • Last login: {user.lastLogin}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge label={user.role} tone="low" />
                <Badge label={user.status} tone={user.status === "inactive" ? "high" : "low"} />
                <button
                  onClick={() => setEditing(user.email)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  Edit
                </button>
                <button className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </Card>
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50">
          <Card className="w-full max-w-xl p-6">
            <h3 className="text-lg font-semibold text-slate-900">Edit User</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[
                "Full Name",
                "Email",
                "Role",
                "Status",
              ].map((label) => (
                <div key={label}>
                  <label className="text-sm font-semibold text-slate-800">{label}</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" defaultValue="" />
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
              <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save</button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
