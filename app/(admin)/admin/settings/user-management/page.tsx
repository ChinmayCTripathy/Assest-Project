"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Trash2 } from "lucide-react";

export default function UserManagementPage() {
  const [editing, setEditing] = useState<any | null>(null);
  const [adding, setAdding] = useState(false);
  const [newUser, setNewUser] = useState<any>({
    name: "",
    email: "",
    role: "admin",
    level: "state",
    status: "active",
    department: "",
  });
   const [list, setList] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const roles = ["admin", "warehouse", "auditor", "maintenance"];
  const [levels, setLevels] = useState<string[]>(["state", "district", "block"]);
  const statuses = ["active", "inactive"];

  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const authHeaders = {
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${token}`
        };

        const [usersRes, profileRes, domainRes] = await Promise.all([
          fetch(`${base}/users`, { headers: authHeaders }),
          fetch(`${base}/users/profile`, {
            headers: {
              ...authHeaders,
              "x-user-email": userEmail || ""
            }
          }),
          fetch(`${base}/settings/dataset-context`, { headers: authHeaders })
        ]);

        const usersData = await usersRes.json();
        const profileData = await profileRes.json();

        setList(usersData || []);
        setCurrentUser(profileData);

        if (domainRes.ok) {
          const domainData = await domainRes.json();
          if (domainData && domainData.domain === "corporate") {
            setLevels(["hq", "branch"]);
          } else {
            setLevels(["state", "district", "block"]);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  // Derived Permissions
  const isSuperAdmin = currentUser?.role?.toLowerCase() === "super-admin";
  const isAdmin = currentUser?.role?.toLowerCase() === "admin";
  const canAddUser = isSuperAdmin || isAdmin;

  const canEditUser = (target: any) => {
    if (isSuperAdmin) return true;
    if (isAdmin) {
      const tRole = (target.role || "").toLowerCase();
      // Admin can only edit warehouse/auditor/maintenance
      return ["warehouse", "auditor", "maintenance"].includes(tRole);
    }
    return false;
  };

  const getAvailableRoles = () => {
    if (isSuperAdmin) return ["super-admin", "admin", "warehouse", "auditor", "maintenance"];
    if (isAdmin) return ["warehouse", "auditor", "maintenance"]; // Admin cannot create Admin/Super-Admin
    return [];
  };

  const stats = [
    { label: "Total Users", value: list.length },
    { label: "Active Users", value: list.filter((u) => u.status === "active").length },
    { label: "Admins", value: list.filter((u) => u.role === "admin").length },
    { label: "Inactive", value: list.filter((u) => u.status === "inactive").length },
  ];

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const result = list.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.role || "").toLowerCase().includes(q) ||
        (u.level || "").toLowerCase().includes(q)
    );

    // Sort: Super-Admins first, then others
    return result.sort((a, b) => {
      const isASuper = a.email === "ivtex.admin.state@gmail.com" || a.email === "sunil@ivtexsolutions.com";
      const isBSuper = b.email === "ivtex.admin.state@gmail.com" || b.email === "sunil@ivtexsolutions.com";
      if (isASuper) return -1;
      if (isBSuper) return 1;
      return 0; // Keep original order for others
    });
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

      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/users/${encodeURIComponent(editing.email)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "x-user-email": userEmail || "",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(editing),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to update user");
      }

      const data = await res.json();
      setList((prev) => prev.map((u) => (u.email === editing.email ? data : u)));
      setEditing(null);
      alert("User updated successfully");
    } catch (err: any) {
      console.error(err);
      setEditError(err.message || "Failed to update user");
    }
  };

  const deleteUser = async (email: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/users/${encodeURIComponent(email)}`, {
        method: "DELETE",
        headers: {
          "ngrok-skip-browser-warning": "true",
          "x-user-email": userEmail || "",
          "Authorization": `Bearer ${token}`
        },
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to delete user");
      }
      setList((prev) => prev.filter((u) => u.email !== email));
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to delete user");
    }
  };

  const addUser = async () => {
    try {
      setAddError(null);
      if (!newUser.name?.trim() || !newUser.email?.trim() || !newUser.department?.trim()) {
        setAddError("Name, Email, and Department are required.");
        return;
      }

      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "x-user-email": userEmail || "",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(newUser),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to add user");
      }
      const data = await res.json();
      setList((prev) => [data, ...prev]);
      setAdding(false);
      setNewUser({ name: "", email: "", role: "warehouse", level: "state", status: "active", department: "" });
    } catch (err: any) {
      setAddError(err.message || "Failed to add user");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="User Management"
        subtitle="Manage system users and access permissions"
        backHref="/admin/dashboard"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{s.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 className="text-lg font-semibold text-slate-900">All Users</h3>
          <div className="flex flex-wrap items-center gap-3">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-80"
              placeholder="Search by name, email, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {canAddUser && (
              <button
                onClick={() => {
                  setAdding(true);
                  setAddError(null);
                }}
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102a63]"
              >
                + Add New User
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <p className="text-center text-slate-500 py-8">No users found.</p>
          ) : (
            filtered.map((user) => {
              const allowedToEdit = canEditUser(user);
              const allowedToDelete = canEditUser(user); // Same logic roughly applies for Delete

              return (
                <div
                  key={user.email}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 hover:bg-slate-100 transition"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#00133c] text-white font-semibold text-lg">
                      {user.name
                        ? user.name
                          .trim()
                          .split(" ")
                          .filter((part: string) => part.length > 0)
                          .map((part: string) => part[0].toUpperCase())
                          .join("")
                          .slice(0, 2) || "U"
                        : "U"}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{user.name || "Unnamed User"}</p>
                      <p className="text-sm text-slate-600">{user.email}</p>
                      <p className="text-xs text-slate-500">
                        {user.department && `${user.department}`}
                        {user.department && user.level && " • "}
                        {user.level && `${user.level.charAt(0).toUpperCase() + user.level.slice(1)} Level`}
                        {user.lastLogin && ` • Last login: ${new Date(user.lastLogin).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge
                      label={user.email === "ivtex.admin.state@gmail.com" || user.email === "sunil@ivtexsolutions.com" ? "Super Admin" : user.role}
                      tone={user.email === "ivtex.admin.state@gmail.com" || user.email === "sunil@ivtexsolutions.com" ? "high" : "low"}
                    />
                    {user.level && <Badge label={user.level} tone="medium" />}
                    <Badge
                      label={user.status}
                      tone={user.status === "active" ? "success" : "error"}
                    />
                    {allowedToEdit && (
                      <button
                        onClick={() => openEdit(user)}
                        className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        Edit
                      </button>
                    )}
                    {allowedToDelete && (
                      <button
                        onClick={() => deleteUser(user.email)}
                        className="rounded-lg border border-rose-300 p-2 text-rose-600 hover:bg-rose-50 transition"
                        aria-label="Delete user"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </Card>

      {/* Add User Modal */}
      {adding && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setAdding(false)}
        >
          <div onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}>
            <Card className="w-full max-w-2xl p-6 bg-white shadow-2xl">
              <h3 className="text-xl font-semibold text-slate-900 mb-6">Add New User</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  { label: "Full Name", key: "name", type: "text" },
                  { label: "Email", key: "email", type: "email" },
                  { label: "Role", key: "role", type: "select", options: getAvailableRoles() },
                  { label: "Level", key: "level", type: "select", options: levels },
                  { label: "Status", key: "status", type: "select", options: statuses },
                  { label: "Department", key: "department", type: "text" },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                    {field.type === "select" ? (
                      <select
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                        value={(newUser as any)[field.key] || ""}
                        onChange={(e) =>
                          setNewUser((prev: any) => ({ ...prev, [field.key]: e.target.value }))
                        }
                      >
                        <option value="">Select {field.label}</option>
                        {(field.options || []).map((opt: string) => (
                          <option key={opt} value={opt}>
                            {opt.charAt(0).toUpperCase() + opt.slice(1)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                        value={(newUser as any)[field.key] || ""}
                        onChange={(e) =>
                          setNewUser((prev: any) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.label}
                      />
                    )}
                  </div>
                ))}
              </div>

              {addError && <p className="mt-4 text-sm text-rose-600">{addError}</p>}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setAdding(false)}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={addUser}
                  className="rounded-lg bg-[#00133c] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#102a63]"
                >
                  Add User
                </button>
              </div>
            </Card>
          </div>
        </div>
      )}


      {/* Edit User Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setEditing(null)}
        >
          <div
            onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
            className="w-full max-w-2xl"
          >
            <Card className="p-6 bg-white shadow-2xl">
              <h3 className="text-xl font-semibold text-slate-900 mb-6">Edit User</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  { label: "Full Name", key: "name", type: "text", disabled: !isSuperAdmin },
                  { label: "Email", key: "email", type: "text", disabled: !isSuperAdmin }, // Only Super-Admin can change email ideally, or Admin for sub-users? 
                  // Requirement: "Email: Editable by Super-Admin for all users. Editable by Admin only for Warehouse and Auditor users."
                  { label: "Role", key: "role", type: "select", options: getAvailableRoles() },
                  { label: "Level", key: "level", type: "select", options: levels },
                  { label: "Status", key: "status", type: "select", options: statuses },
                  { label: "Department", key: "department", type: "text" },
                ].map((field) => {
                  // Dynamic disable logic override
                  let isDisabled = field.disabled;
                  if (field.key === "email") {
                    // Super-Admin can edit all emails.
                    // Admin can edit only permissions checked by `canEditUser`. But specific rule says "Admin can edit Email... of Warehouse".
                    // `canEditUser` returns true for Admin vs Warehouse.
                    // So if `canEditUser` is true, we allow email edit? 
                    // Wait, `canEditUser` is checked before opening modal.
                    // So we just need to disable it if *field* says so? 
                    // Re-reading rule: "Email: Editable by Super-Admin for all. Editable by Admin only for Warehouse/Auditor."
                    // If I am Admin editing Warehouse, `canEditUser` is true. `isSuperAdmin` is false.
                    // So I need `disabled: !canEditUser(editing)` basically. But `canEditUser` is already checked to OPEN the modal.
                    // So actually, Email SHOULD be editable for allowed targets. 
                    // The logic `disabled: !isSuperAdmin` I put above is too strict if Admin can edit Warehouse email.
                    // I will fix this in logic below.
                    isDisabled = false;
                  }
                  if (field.key === "name") {
                    isDisabled = !isSuperAdmin; // Strict rule: Name immutable unless Super-Admin
                  }

                  return (
                    <div key={field.key}>
                      <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                      {field.type === "select" ? (
                        <select
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                          value={(editing as any)[field.key] || ""}
                          onChange={(e) =>
                            setEditing((prev: any) => ({ ...prev, [field.key]: e.target.value }))
                          }
                        >
                          {(field.options || []).map((opt: string) => (
                            <option key={opt} value={opt}>
                              {opt.charAt(0).toUpperCase() + opt.slice(1)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          disabled={isDisabled}
                          className={`mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c] ${isDisabled ? "bg-slate-100 text-slate-500 cursor-not-allowed" : ""}`}
                          value={(editing as any)[field.key] || ""}
                          onChange={(e) =>
                            setEditing((prev: any) => ({ ...prev, [field.key]: e.target.value }))
                          }
                        />
                      )}
                    </div>
                  )
                })}
              </div>

              {editError && <p className="mt-4 text-sm text-rose-600">{editError}</p>}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setEditError(null);
                    setEditing(null);
                  }}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  className="rounded-lg bg-[#00133c] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#102a63]"
                >
                  Save Changes
                </button>
              </div>
            </Card>
          </div>
        </div>
      )}

    </div>
  );
}

