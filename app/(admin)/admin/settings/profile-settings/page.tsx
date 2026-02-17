"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Eye, EyeOff } from "lucide-react";

type Profile = {
  name: string;
  initials: string;
  email: string;
  phone: string;
  department: string;
  employeeId: string;
  role: string;
  lastPasswordChange?: string;
  lastLogin?: string;
  location?: string;
  ip?: string;
};

export default function ProfileSettingsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [tab, setTab] = useState<"profile" | "security">("profile");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<Profile | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pwdForm, setPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });
  const [pwdMessage, setPwdMessage] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");

        if (!token) {
          console.warn("No token found, redirecting to login");
          // Optional: You might want to use useRouter().push("/login") here, 
          // but we can't easily add useRouter hook inside this useEffect if it's not already top-level. 
          // Fortunately, window.location works.
          window.location.href = "/login";
          return;
        }

        const res = await fetch(`${base}/users/profile`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "x-user-email": userEmail || "",
            "Authorization": `Bearer ${token}`
          }
        });
        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }
        const data = await res.json();
        setProfile(data);
        setForm(data);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  const save = async () => {
    if (!form) return;
    setMessage(null);
    setFormError(null);
    if (!form.name?.trim() || !form.employeeId?.trim() || !form.email?.trim() || !form.phone?.trim() || !form.department?.trim() || !form.role?.trim()) {
      setFormError("All fields are required.");
      return;
    }
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/users/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setProfile(data.profile);
      setForm(data.profile);
      setMessage("Profile updated.");
    } catch (err) {
      setMessage("Failed to update profile.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Profile Settings" subtitle="Manage your account information and preferences" backHref="/admin/dashboard" />
      <div className="flex gap-3">
        <button
          onClick={() => setTab("profile")}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === "profile" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
        >
          Profile Information
        </button>
        <button
          onClick={() => setTab("security")}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === "security" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}
        >
          Security
        </button>
      </div>
      {tab === "profile" && form && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4">
            <div className="flex flex-col items-center gap-3">
              {(() => {
                const display = profile || form;
                return (
                  <>
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-900 text-2xl font-semibold text-white">
                      {display?.initials}
                    </div>
                    <p className="text-lg font-semibold text-slate-900">{display?.name}</p>
                    <p className="text-sm text-slate-600">{display?.role}</p>
                    <div className="space-y-1 text-sm text-slate-600">
                      <p>{display?.email}</p>
                      <p>{display?.phone}</p>
                      <p>{display?.department}</p>
                      <p>{display?.employeeId}</p>
                    </div>
                  </>
                );
              })()}
            </div>
          </Card>
          <Card className="lg:col-span-2 p-4">
            <h3 className="text-lg font-semibold text-slate-900">Personal Information</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[
                { label: "Full Name", key: "name" },
                { label: "Employee ID", key: "employeeId" },
                { label: "Email Address", key: "email" },
                { label: "Phone Number", key: "phone" },
                { label: "Department", key: "department" },
                { label: "Role", key: "role" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                  <input
                    className={`mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm ${field.key === "role" || field.key === "employeeId" ? "bg-slate-100 text-slate-500 cursor-not-allowed" : ""}`}
                    value={(form as any)[field.key] || ""}
                    disabled={field.key === "role" || field.key === "employeeId"}
                    onChange={(e) =>
                      setForm((prev) => {
                        if (!prev) return prev;
                        return { ...prev, [field.key]: e.target.value };
                      })
                    }
                  />
                </div>
              ))}
            </div>
            <button onClick={save} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
              Save Changes
            </button>
            {formError && <p className="mt-2 text-sm text-rose-600">{formError}</p>}
            {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
          </Card>
        </div>
      )}
      {tab === "security" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4 lg:col-span-2">
            <h3 className="text-lg font-semibold text-slate-900">Change Password</h3>
            <div className="mt-3 space-y-3">
              {[
                { label: "Current Password", key: "current" },
                { label: "New Password", key: "next" },
                { label: "Confirm New Password", key: "confirm" },
              ].map((field) => (
                <div key={field.key}>
                  <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                  <div className="mt-1 flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <input
                      className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                      type={showPwd[field.key as keyof typeof showPwd] ? "text" : "password"}
                      value={(pwdForm as any)[field.key]}
                      onChange={(e) => setPwdForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPwd((prev) => ({
                          ...prev,
                          [field.key]: !prev[field.key as keyof typeof showPwd],
                        }))
                      }
                      className="text-slate-500 hover:text-slate-700"
                      aria-label="Toggle visibility"
                    >
                      {showPwd[field.key as keyof typeof showPwd] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-slate-700">
              <p className="font-semibold">Password Requirements:</p>
              <ul className="list-disc pl-5">
                <li>Minimum 8 characters</li>
                <li>At least one uppercase letter</li>
                <li>At least one number</li>
                <li>At least one special character</li>
              </ul>
            </div>
            <button
              onClick={async () => {
                // Frontend Validation
                setPwdMessage(null);
                setPwdError(null);

                // 1. All fields required
                if (!pwdForm.current || !pwdForm.next || !pwdForm.confirm) {
                  setPwdError("All password fields are required.");
                  return;
                }

                // 2. New !== Current
                if (pwdForm.next === pwdForm.current) {
                  setPwdError("New password must be different from current password.");
                  return;
                }

                // 3. Match Confirmation
                if (pwdForm.next !== pwdForm.confirm) {
                  setPwdError("Passwords do not match.");
                  return;
                }

                // 4. Complexity Regex
                // Allows any character as long as it has 1 Upper, 1 Digit, 1 Special/Symbol
                const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
                if (!passwordRegex.test(pwdForm.next)) {
                  setPwdError("Password must differ from old one and meet requirements: 8+ chars, 1 uppercase, 1 number, 1 special char.");
                  return;
                }

                try {
                  const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail");
                  const token = sessionStorage.getItem("token") || localStorage.getItem("token");
                  const res = await fetch(`${base}/users/change-password`, {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      "ngrok-skip-browser-warning": "true",
                      "x-user-email": userEmail || "",
                      "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({ email: userEmail, oldPassword: pwdForm.current, newPassword: pwdForm.next }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Failed to update password");
                  setPwdMessage("Password updated successfully. Please use the new password for next login.");
                  setPwdForm({ current: "", next: "", confirm: "" });
                  setProfile((prev) => (prev ? { ...prev, lastPasswordChange: data.lastPasswordChange } : prev));
                } catch (err: any) {
                  setPwdMessage(null); // Clear success message if any
                  setPwdError(err.message || "Failed to update password.");
                }
              }}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Update Password
            </button>
            {pwdError && <p className="mt-2 text-sm text-rose-600">{pwdError}</p>}
            {pwdMessage && <p className="mt-2 text-sm text-slate-600">{pwdMessage}</p>}
          </Card>
          <Card className="p-4 bg-rose-50">
            <h3 className="text-lg font-semibold text-slate-900">Security Information</h3>
            <p className="mt-2 text-sm text-slate-600">
              Last Password Change:{" "}
              <strong>{profile?.lastPasswordChange ? new Date(profile.lastPasswordChange).toDateString() : "Unknown"}</strong>
            </p>
            <p className="text-sm text-slate-600">
              Last Login: <strong>{profile?.lastLogin || "Unknown"}</strong>
            </p>
            <p className="text-sm text-slate-600">
              Location: <strong>{profile?.location || "Unknown"}</strong>
            </p>
            <p className="text-sm text-slate-600">
              IP Address: <strong>{profile?.ip || "Unknown"}</strong>
            </p>
          </Card>
        </div>
      )
      }
    </div >
  );
}
