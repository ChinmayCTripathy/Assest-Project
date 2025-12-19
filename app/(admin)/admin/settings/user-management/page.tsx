"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Trash2 } from "lucide-react";

export default function UserManagementPage() {
  const [editing, setEditing] = useState<any | null>(null);
  const [adding, setAdding] = useState(false);
  const [newUser, setNewUser] = useState<any>({ name: "", email: "", role: "admin", level: "state", status: "active", department: "" });
  const [list, setList] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const roles = ["admin", "warehouse", "auditor", "maintenance"];
  const levels = ["state", "district", "block"];
  const statuses = ["active", "inactive"];

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/users`, { headers: { "ngrok-skip-browser-warning": "true" } });
        const data = await res.json();
        setList(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const stats = [
    { label: "Total Users", value: list.length },
    { label: "Active Users", value: list.filter((u) => u.status === "active").length },
    { label: "Admins", value: list.filter((u) => u.role === "admin").length },
    { label: "Inactive", value: list.filter((u) => u.status === "inactive").length },
  ];

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return list.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.role || "").toLowerCase().includes(q) ||
        (u.level || "").toLowerCase().includes(q)
    );
  }, [list, search]);

  const openEdit = (user: any) => {
    setEditing({ ...user });
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      setEditError(null);
      if (!editing.name?.trim() || !editing.email?.trim() || !editing.department?.trim()) {
        setEditError("Name, Email, and Department are required.");
        return;
      }
      const res = await fetch(`${base}/users/${encodeURIComponent(editing.email)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      setList((prev) => prev.map((u) => (u.email === editing.email ? data : u)));
      setEditing(null);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteUser = async (email: string) => {
    try {
      await fetch(`${base}/users/${encodeURIComponent(email)}`, {
        method: "DELETE",
        headers: { "ngrok-skip-browser-warning": "true" },
      });
      setList((prev) => prev.filter((u) => u.email !== email));
    } catch (err) {
      console.error(err);
    }
  };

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">All Users</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-80"
              placeholder="Search user, email, role, level..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              onClick={() => {
                setAdding(true);
                setNewUser({ name: "", email: "", role: "admin", level: "state", status: "active", department: "" });
                setAddError(null);
              }}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              + Add New User
            </button>
          </div>
        </div>
        <div className="mt-3 space-y-3">
          {filtered.map((user) => (
            <div key={user.email} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white">{user.name.split(" ").map((n) => n[0]).join("")}</div>
                <div>
                  <p className="font-semibold text-slate-900">{user.name}</p>
                  <p className="text-sm text-slate-600">{user.email}</p>
                  <p className="text-xs text-slate-500">
                    {user.department} • Last login: {user.lastLogin} {user.level ? `• ${user.level}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge label={user.role} tone="low" />
                {user.level && <Badge label={user.level} tone="medium" />}
                <Badge label={user.status} tone={user.status === "inactive" ? "high" : "low"} />
                <button
                  onClick={() => openEdit(user)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteUser(user.email)}
                  className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  aria-label="Delete user"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50">
          <Card className="w-full max-w-xl p-6">
            <h3 className="text-lg font-semibold text-slate-900">Add User</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[
                { label: "Full Name", key: "name", type: "text" },
                { label: "Email", key: "email", type: "text" },
                { label: "Role", key: "role", type: "select", options: roles },
                { label: "Level", key: "level", type: "select", options: levels },
                { label: "Status", key: "status", type: "select", options: statuses },
                { label: "Department", key: "department", type: "text" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                  {field.type === "select" ? (
                    <select
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      value={(newUser as any)[field.key] || ""}
                      onChange={(e) => setNewUser((prev: any) => ({ ...prev, [field.key]: e.target.value }))}
                    >
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      value={(newUser as any)[field.key] || ""}
                      onChange={(e) => setNewUser((prev: any) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setAdding(false)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    setAddError(null);
                    if (!newUser.name?.trim() || !newUser.email?.trim() || !newUser.department?.trim()) {
                      setAddError("Name, Email, and Department are required.");
                      return;
                    }
                    const res = await fetch(`${base}/users`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
                      body: JSON.stringify(newUser),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || "Failed to add user");
                    setList((prev) => [data, ...prev]);
                    setNewUser({ name: "", email: "", role: "admin", level: "state", status: "active", department: "" });
                    setAdding(false);
                  } catch (err) {
                    console.error(err);
                    setAddError((err as any)?.message || "Failed to add user");
                  }
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
            {addError && <p className="mt-2 text-sm text-rose-600">{addError}</p>}
          </Card>
        </div>
      )}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50">
          <Card className="w-full max-w-xl p-6">
            <h3 className="text-lg font-semibold text-slate-900">Edit User</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[
                { label: "Full Name", key: "name", type: "text" },
                { label: "Email", key: "email", type: "text" },
                { label: "Role", key: "role", type: "select", options: roles },
                { label: "Level", key: "level", type: "select", options: levels },
                { label: "Status", key: "status", type: "select", options: statuses },
                { label: "Department", key: "department", type: "text" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                  {field.type === "select" ? (
                    <select
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      value={(editing as any)[field.key] || ""}
                      onChange={(e) => setEditing((prev: any) => ({ ...prev, [field.key]: e.target.value }))}
                    >
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      value={(editing as any)[field.key] || ""}
                      onChange={(e) => setEditing((prev: any) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  setEditError(null);
                  setEditing(null);
                }}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button onClick={saveEdit} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save</button>
            </div>
            {editError && <p className="mt-2 text-sm text-rose-600">{editError}</p>}
          </Card>
        </div>
      )}
    </div>
  );
}
