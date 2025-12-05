"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Lock, Mail } from "lucide-react";
import Image from "next/image";

import CmImg from "./cm.png";
import KanakImg from "./KanakDeputy.png";
import PravatiImg from "./Smt_Pravati_Parida.png";
import CabinetImg from "./Cabinet_Minister.png";
import DirectorImg from "./Director_of_public_health_Dr_Nilakantha_Mishra.png";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("user@osmcl.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const leaders = [
    { src: CmImg, name: "Shri Mohan Charan Majhi", title: "Hon'ble Chief Minister" },
    { src: KanakImg, name: "Shri Kanak Vardhan Singh Deo", title: "Hon'ble Deputy Minister" },
    { src: PravatiImg, name: "Smt. Pravati Parida", title: "Hon'ble Deputy Minister" },
    { src: CabinetImg, name: "Dr. Mukesh Mahaling", title: "Minister for Health and Family Welfare of Odisha" },
    { src: DirectorImg, name: "Dr. Nilakantha Mishra", title: "Director of Public Health" },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const lower = email.toLowerCase();

    const variants = [
      { suffix: ".admin.state@osmcl.com", role: "admin", level: "state" },
      { suffix: ".warehouse.state@osmcl.com", role: "warehouse", level: "state" },
      { suffix: ".auditor.state@osmcl.com", role: "auditor", level: "state" },
      { suffix: ".admin.district@osmcl.com", role: "admin", level: "district" },
      { suffix: ".warehouse.district@osmcl.com", role: "warehouse", level: "district" },
      { suffix: ".auditor.district@osmcl.com", role: "auditor", level: "district" },
      { suffix: ".admin.block@osmcl.com", role: "admin", level: "block" },
      { suffix: ".warehouse.block@osmcl.com", role: "warehouse", level: "block" },
      { suffix: ".auditor.block@osmcl.com", role: "auditor", level: "block" },
    ] as const;

    const match = variants.find((v) => lower.endsWith(v.suffix));
    if (!match) {
      setError(
        "Access requires an email ending with .admin/.warehouse/.auditor.(state|district|block)@osmcl.com"
      );
      return;
    }

    const defaults = {
      district: match.level === "state" ? "" : "Khordha",
      block: match.level === "block" ? "Block A" : "",
    };

    setError("");
    if (typeof window !== "undefined") {
      sessionStorage.setItem("userRole", match.role);
      sessionStorage.setItem("userLevel", match.level);
      sessionStorage.setItem("userEmail", email);
      sessionStorage.setItem("userDistrict", defaults.district);
      sessionStorage.setItem("userBlock", defaults.block);
    }
    router.push("/admin/dashboard");
  };

  return (
    <div className="min-h-screen bg-white px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex-1 text-center lg:text-left space-y-4">
          <div>
            <h1 className="text-3xl font-bold text-indigo-600 sm:text-4xl">AI-AMS</h1>
            <p className="text-sm font-semibold text-slate-700">OSMCL (Odisha State Medical Corporation Limited)</p>
            <p className="mt-1 text-base text-slate-600 sm:text-lg">AI-Enabled Asset Management System</p>
          </div>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col items-center sm:col-span-2">
              <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-orange-100 shadow-sm sm:h-28 sm:w-28">
                <Image src={leaders[0].src} alt={leaders[0].name} className="h-full w-full object-cover" priority />
              </div>
              <p className="mt-3 text-base font-semibold text-slate-900">{leaders[0].name}</p>
              <p className="text-sm text-slate-600">{leaders[0].title}</p>
            </div>
            {leaders.slice(1).map((leader) => (
              <div key={leader.name} className="flex flex-col items-center">
                <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-orange-100 shadow-sm sm:h-24 sm:w-24">
                  <Image src={leader.src} alt={leader.name} className="h-full w-full object-cover" />
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900 text-center sm:text-base">{leader.name}</p>
                <p className="text-xs text-slate-600 text-center sm:text-sm">{leader.title}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 w-full">
          <div className="w-full rounded-3xl border border-[#0b2145] bg-[#0b2145] p-6 text-white shadow-2xl sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                <BadgeCheck className="h-6 w-6 text-orange-400" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-300">OSMCL</p>
                <h2 className="text-2xl font-bold sm:text-3xl">Sign In</h2>
              </div>
            </div>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-slate-100">Email Address</label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-500 bg-white/10 px-3 py-2">
                  <Mail className="h-4 w-4 text-slate-300" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-sm text-white placeholder:text-slate-300 outline-none"
                    placeholder="user.admin@osmcl.com"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-100">Password</label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-500 bg-white/10 px-3 py-2">
                  <Lock className="h-4 w-4 text-slate-300" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent text-sm text-white placeholder:text-slate-300 outline-none"
                    placeholder="Enter your password"
                  />
                </div>
              </div>
              {error && <p className="text-sm text-rose-300">{error}</p>}
              <div className="flex flex-col items-start justify-between gap-2 text-sm text-slate-200 sm:flex-row sm:items-center">
                <button type="button" className="font-semibold hover:text-white">
                  Forgot password?
                </button>
                <span className="text-slate-300">AI-AMS Access</span>
              </div>
              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                LOGIN
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
