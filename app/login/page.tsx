"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/app/components/Card";
import { BadgeCheck, Lock, Mail } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("user@osmcl.com");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push("/admin/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 px-4 py-10">
      <Card className="w-full max-w-xl p-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <BadgeCheck className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-semibold text-orange-500">OSMCL Asset Management</h1>
          <p className="text-sm text-slate-600">Sign in to access your dashboard</p>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-semibold text-slate-800">Email Address</label>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <Mail className="h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
                placeholder="user@osmcl.com"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-800">Password</label>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <Lock className="h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
                placeholder="Enter your password"
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-transparent">.</span>
            <button type="button" className="font-semibold text-slate-700 hover:text-slate-900">
              Forgot password?
            </button>
          </div>
          <button
            type="submit"
            className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Sign In
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-500">AI-Powered Asset Management System</p>
      </Card>
    </div>
  );
}
