"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Database, ShieldAlert, CheckCircle, RefreshCw } from "lucide-react";

export default function DatasetConfigPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api";
  const [activeDomain, setActiveDomain] = useState<string>("medical");
  const [selectedDomain, setSelectedDomain] = useState<string>("medical");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
    const isSuperAdmin = 
      userEmail.toLowerCase() === "ivtex.admin.state@gmail.com" || 
      userEmail.toLowerCase() === "trishita.c@ivtexsolutions.com" ||
      userEmail.toLowerCase() === "info_tech@ivtexsolutions.com" ||
      userEmail.toLowerCase() === "sunil@ivtexsolutions.com";

    if (!isSuperAdmin) {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    setAuthorized(true);

    const loadContext = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/settings/dataset-context`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            "Authorization": `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          setActiveDomain(data.domain);
          setSelectedDomain(data.domain);
        } else {
          console.error("Failed to load dataset context:", res.status);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadContext();
  }, [base]);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/settings/dataset-context`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ domain: selectedDomain })
      });

      const data = await res.json();

      if (res.ok) {
        setActiveDomain(selectedDomain);
        setMessage("Dataset domain switched successfully. Reloading platform context...");
        setTimeout(() => {
          window.location.href = "/admin/dashboard";
        }, 1500);
      } else {
        setError(data.error || "Failed to switch dataset domain context.");
      }
    } catch (err) {
      setError("Server connection failed. Could not update settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="space-y-4">
        <PageHeader title="Access Denied" subtitle="Super-admin authorization required" backHref="/admin/dashboard" />
        <Card className="flex flex-col items-center gap-4 p-8 text-center border-rose-200 bg-rose-50/50">
          <ShieldAlert className="h-12 w-12 text-rose-600 animate-bounce" />
          <h3 className="text-xl font-bold text-rose-900">Unauthorized Access</h3>
          <p className="max-w-md text-sm text-rose-700">
            The Dataset Configuration panel is exclusively accessible by IVTEX Super-Admin accounts.
            Please sign out and sign in with authorized credentials to manage platform-wide dataset settings.
          </p>
        </Card>
      </div>
    );
  }

  const options = [
    {
      id: "medical",
      title: "Medical Dataset (Default)",
      subtitle: "Healthcare & Public Health Operations",
      assets: "Ventilators, X-Ray, ECG, Surgical Tables, Dental Chairs",
      inventory: "Surgical Gloves, Saline Bottles, FFP2 Masks, Syringes",
      admin: "ivtex.admin.state@gmail.com",
      accent: "border-indigo-500 bg-indigo-50/20"
    },
    {
      id: "osmcl_v2",
      title: "OSMCL v2 (Full-Feature)",
      subtitle: "Medical + Office + All Modules Enabled",
      assets: "MRI, Ventilators + Office Tables, ACs, CCTV, DG Sets, Lifts, Desktops",
      inventory: "Surgical Gloves, Saline + Toner, A4 Paper, Cleaning Supplies",
      admin: "ivtex.admin.state@gmail.com",
      accent: "border-purple-500 bg-purple-50/20"
    },
    {
      id: "discom",
      title: "Electricity Distribution (Discom Grid)",
      subtitle: "Power Transmission & Substations Maintenance",
      assets: "Step-Down Power Transformers, SF6 Switchgear, Smart Energy Meters",
      inventory: "Transformer Oil Drums, Pin & Disc Insulators, Conductor Cables, HT Fuses",
      admin: "dc@ivtexsolutions.com",
      accent: "border-orange-500 bg-orange-50/20"
    },
    {
      id: "bank",
      title: "Commercial Banking (ATM Network)",
      subtitle: "Retail Banking Terminals & Branch Security",
      assets: "NCR & Diebold ATMs, Glory Cash Recyclers, Godrej Matrix Vaults, CCTV Cameras",
      inventory: "Thermal Receipt Rolls, Cheque Books, Security Seals, Passbooks",
      admin: "bm@ivtexsolutions.com",
      accent: "border-emerald-500 bg-emerald-50/20"
    },
    {
      id: "corporate",
      title: "Corporate (IVTEX Solutions)",
      subtitle: "Enterprise IT Assets & Operations Management",
      assets: "Dell G15 Laptops, HP Laserjet Printers, Cisco Switches, APC UPS, Tower Servers",
      inventory: "Cat6 Ethernet Cables, Logitech Keyboards & Mice, Toner Cartridges, A4 Paper Reams",
      admin: "info_tech@ivtexsolutions.com",
      accent: "border-blue-500 bg-blue-50/20"
    },
    {
      id: "police",
      title: "Police Facility (PAMS)",
      subtitle: "Police Station & Security Fleet Operations",
      assets: "Scorpio Patrol Vehicles, INSAS Rifles, Wireless Sets, CCTV PTZ Cameras, Evidence Bags",
      inventory: "Ammunition Stocks, Fingerprint Powder, Biometric Scanners, Vehicle Tires",
      admin: "info_tech@ivtexsolutions.com",
      accent: "border-rose-500 bg-rose-50/20"
    }
  ];

  return (
    <div className="space-y-4">
      <PageHeader 
        title="Dataset Configuration" 
        subtitle="Manage the active dataset domain context for the AIAMS platform globally" 
        backHref="/admin/dashboard" 
      />

      <Card className="p-6 space-y-6 bg-white shadow-sm border border-slate-100">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Database className="h-5 w-5 text-indigo-600" />
            Switch Active Domain Context
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Updating the active domain switches the persistent database collection routing globally for all users.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {options.map((opt) => {
            const isSelected = selectedDomain === opt.id;
            const isActive = activeDomain === opt.id;
            
            return (
              <div
                key={opt.id}
                onClick={() => setSelectedDomain(opt.id)}
                className={`relative flex flex-col justify-between p-5 rounded-2xl border-2 cursor-pointer transition duration-200 shadow-sm ${
                  isSelected 
                    ? opt.accent 
                    : "border-slate-200 bg-white hover:border-slate-300 hover:shadow"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900">{opt.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.subtitle}</p>
                    </div>
                    {isActive && (
                      <span className="bg-slate-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                    <p><strong>Key Assets:</strong> {opt.assets}</p>
                    <p><strong>Consumables:</strong> {opt.inventory}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Admin: <strong className="text-slate-700">{opt.admin}</strong></span>
                  <div className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                    isSelected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white"
                  }`}>
                    {isSelected && <CheckCircle className="h-4 w-4" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3 pt-4 border-t border-slate-100 justify-end">
          <button
            onClick={handleSave}
            disabled={saving || selectedDomain === activeDomain}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow transition duration-200 ${
              selectedDomain === activeDomain 
                ? "bg-slate-300 cursor-not-allowed" 
                : "bg-orange-500 hover:bg-orange-600"
            }`}
          >
            {saving ? "Saving changes..." : "Save Changes"}
          </button>
        </div>

        {message && (
          <div className="flex items-center gap-2 p-3 text-sm rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-3 text-sm rounded-xl bg-rose-50 text-rose-800 border border-rose-100">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
