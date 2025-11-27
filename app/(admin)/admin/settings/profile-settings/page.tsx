"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { profile } from "@/lib/mockData/users";

export default function ProfileSettingsPage() {
  const [tab, setTab] = useState<"profile" | "security">("profile");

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
      {tab === "profile" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4">
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-900 text-2xl font-semibold text-white">{profile.initials}</div>
              <p className="text-lg font-semibold text-slate-900">{profile.name}</p>
              <p className="text-sm text-slate-600">{profile.role}</p>
              <div className="space-y-1 text-sm text-slate-600">
                <p>{profile.email}</p>
                <p>{profile.phone}</p>
                <p>{profile.department}</p>
                <p>{profile.employeeId}</p>
              </div>
            </div>
          </Card>
          <Card className="lg:col-span-2 p-4">
            <h3 className="text-lg font-semibold text-slate-900">Personal Information</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[
                { label: "Full Name", value: profile.name },
                { label: "Employee ID", value: profile.employeeId },
                { label: "Email Address", value: profile.email },
                { label: "Phone Number", value: profile.phone },
                { label: "Department", value: profile.department },
                { label: "Role", value: profile.role },
              ].map((field) => (
                <div key={field.label}>
                  <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" defaultValue={field.value} />
                </div>
              ))}
            </div>
            <button className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Save Changes</button>
          </Card>
        </div>
      )}
      {tab === "security" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4 lg:col-span-2">
            <h3 className="text-lg font-semibold text-slate-900">Change Password</h3>
            <div className="mt-3 space-y-3">
              {[
                "Current Password",
                "New Password",
                "Confirm New Password",
              ].map((label) => (
                <div key={label}>
                  <label className="text-sm font-semibold text-slate-800">{label}</label>
                  <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" type="password" />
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
            <button className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Update Password</button>
          </Card>
          <Card className="p-4 bg-rose-50">
            <h3 className="text-lg font-semibold text-slate-900">Security Information</h3>
            <p className="mt-2 text-sm text-slate-600">Last Password Change: <strong>30 days ago</strong></p>
            <p className="text-sm text-slate-600">Last Login: <strong>2025-11-20 09:30 AM</strong></p>
            <p className="text-sm text-slate-600">Login Location: <strong>Mumbai, India</strong></p>
          </Card>
        </div>
      )}
    </div>
  );
}
