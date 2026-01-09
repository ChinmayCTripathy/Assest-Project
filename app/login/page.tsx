"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Eye, EyeOff, Lock, Mail } from "lucide-react";
import Image from "next/image";
import assetLogo from "../components/asset_logo.jpeg";

import CmImg from "./cm.png";
import KanakImg from "./KanakDeputy.png";
import PravatiImg from "./Smt_Pravati_Parida.png";
import CabinetImg from "./Cabinet_Minister.png";
//import DirectorImg from "./Director_of_public_health_Dr_Nilakantha_Mishra.png";

const REQUIRED_PASSWORD = "Test@123";
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[\d\W]).+$/;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("user@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  const leaders = [
    { src: CmImg, name: "Shri Mohan Charan Majhi", title: "Hon'ble Chief Minister" },
    { src: KanakImg, name: "Shri Kanak Vardhan Singh Deo", title: "Hon'ble Deputy Minister" },
    { src: PravatiImg, name: "Smt. Pravati Parida", title: "Hon'ble Deputy Minister" },
    { src: CabinetImg, name: "Dr. Mukesh Mahaling", title: "Minister for Health and Family Welfare of Odisha" },
    //{ src: DirectorImg, name: "Dr. Nilakantha Mishra", title: "Director of Public Health" },
  ];
  const visibleLeaders = leaders.filter(Boolean);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const lower = email.toLowerCase();

    if (!PASSWORD_RULE.test(password)) {
      setError("Password must include uppercase, lowercase, and a number/symbol.");
      return;
    }
    if (password !== REQUIRED_PASSWORD) {
      setError("Invalid password.");
      return;
    }

    const variants = [
      { suffix: ".admin.state@gmail.com", role: "admin", level: "state" },
      { suffix: ".warehouse.state@gmail.com", role: "warehouse", level: "state" },
      { suffix: ".auditor.state@gmail.com", role: "auditor", level: "state" },
      { suffix: ".admin.district@gmail.com", role: "admin", level: "district" },
      { suffix: ".warehouse.district@gmail.com", role: "warehouse", level: "district" },
      { suffix: ".auditor.district@gmail.com", role: "auditor", level: "district" },
      { suffix: ".admin.block@gmail.com", role: "admin", level: "block" },
      { suffix: ".warehouse.block@gmail.com", role: "warehouse", level: "block" },
      { suffix: ".auditor.block@gmail.com", role: "auditor", level: "block" },
    ] as const;

    const match = variants.find((v) => lower.endsWith(v.suffix));
    if (!match) {
      setError("Use an email ending with .admin/.warehouse/.auditor.(state|district|block)@gmail.com");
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
      localStorage.setItem("userRole", match.role);
      localStorage.setItem("userLevel", match.level);
      localStorage.setItem("userEmail", email);
      localStorage.setItem("userDistrict", defaults.district);
      localStorage.setItem("userBlock", defaults.block);
      localStorage.setItem("authUpdatedAt", String(Date.now()));
    }
    router.push("/admin/dashboard");
  };

  return (
    <div className="min-h-screen bg-white px-4 py-10 lg:flex lg:items-center lg:px-14">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-16 lg:flex-row lg:items-center lg:justify-between lg:gap-32">
        <div className="flex flex-col items-center gap-10 lg:basis-7/12">
          <LeaderCard leader={visibleLeaders[0]} large />
          <div className="grid grid-cols-2 gap-x-28 gap-y-18 justify-items-center">
            {visibleLeaders.slice(1).map((leader, idx) => {
              const remainderIsOdd = visibleLeaders.slice(1).length % 2 === 1;
              const isLastOdd = remainderIsOdd && idx === visibleLeaders.slice(1).length - 1;
              return (
                <div key={leader?.name || idx} className={isLastOdd ? "col-span-2 justify-self-center" : ""}>
                  <LeaderCard leader={leader} />
                </div>
              );
            })}
          </div>
          <div className="pt-2 text-center">
            <h1 className="text-3xl font-bold text-indigo-600">AI-AMS</h1>
            <p className="text-sm font-semibold text-slate-700">OSMCL (Odisha State Medical Corporation Limited)</p>
            <p className="mt-1 text-base text-slate-600">AI-Enabled Asset Management System</p>
          </div>
        </div>

        <div className="flex w-full justify-center lg:basis-5/12">
          <div className="w-full max-w-[23rem] min-h-[23rem] rounded-3xl border border-[#0b2145] bg-[#0b2145] p-6 text-white shadow-2xl sm:p-11">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                <Image src={assetLogo} alt="OSMCL Logo" className="h-14 w-14 rounded-lg object-contain" />
              </div>
              <div>

                <h2 className="text-3xl font-semibold">Sign In</h2>
              </div>
            </div>
            <form onSubmit={submit} className="mt-6 space-y-5">
              <div>
                <label className="text-m font-semibold text-slate-100">Email Address</label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-3 shadow-sm">
                  <Mail className="h-5 w-5 text-slate-500 opacity-70" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                    placeholder="user@gmail.com"
                    suppressHydrationWarning
                  />
                </div>
              </div>
              <div>
                <label className="text-m font-semibold text-slate-100">Password</label>
                <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-3 shadow-sm">
                  <Lock className="h-5 w-5 text-slate-500 opacity-70" />
                  <input
                    suppressHydrationWarning
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="text-slate-500 opacity-70 hover:text-slate-700"
                    aria-label={showPwd ? "Hide password" : "Show password"}
                    suppressHydrationWarning={true}
                  >
                    {showPwd ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              {error && <p className="text-sm text-rose-300">{error}</p>}
              <div className="flex items-center justify-between text-sm text-slate-200">
                <button
                  type="button"
                  className="cursor-not-allowed font-semibold text-slate-400"
                  disabled
                  aria-disabled="true"
                  title="Not available yet"
                >
                  Forgot password?
                </button>
                <span className="text-slate-300">AI-AMS Access</span>
              </div>
              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-orange-500 px-4 py-3 text-m font-bold text-white transition hover:bg-orange-600"
                suppressHydrationWarning={true}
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

function LeaderCard({ leader, large = false }: { leader: any; large?: boolean }) {
  if (!leader) return null;

  return (
    <div className="flex flex-col items-center">
      <div
        className={`overflow-hidden rounded-full border-4 border-orange-100 shadow-sm ${large ? "h-32 w-32 sm:h-36 sm:w-36" : "h-24 w-24 sm:h-28 sm:w-28"}`}
      >
        <Image src={leader.src} alt={leader.name} className="h-full w-full object-cover" priority={large} />
      </div>
      <p className="mt-2 text-sm font-semibold text-slate-900 text-center">{leader.name}</p>
      <p className="text-xs text-slate-600 text-center">{leader.title}</p>
    </div>
  );
}
