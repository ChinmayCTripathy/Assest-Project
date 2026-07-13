"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Building2, Phone, Mail, Calendar } from "lucide-react";

type AmcEntry = {
  assetId: string;
  asset: string;
  vendor: string;
  contact: string;
  start: string;
  end: string;
  status: string;
  daysLeft?: number;
};

type VendorGroup = {
  name: string;
  contact: string;
  assets: {
    assetId: string;
    assetName: string;
    contractStart: string;
    contractEnd: string;
    status: string;
    daysLeft?: number;
  }[];
};

export default function VendorHistoryPage() {
  const [amcData, setAmcData] = useState<AmcEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${backendBase}/maintenance/amc`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          setAmcData(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [backendBase]);

  // Group by vendor
  const vendorMap: Record<string, VendorGroup> = {};
  amcData.forEach((entry) => {
    const vendorKey = (entry.vendor || "Unknown Vendor").toLowerCase().trim();
    if (!vendorMap[vendorKey]) {
      vendorMap[vendorKey] = {
        name: entry.vendor || "Unknown Vendor",
        contact: entry.contact || "-",
        assets: [],
      };
    }
    vendorMap[vendorKey].assets.push({
      assetId: entry.assetId,
      assetName: entry.asset,
      contractStart: entry.start,
      contractEnd: entry.end,
      status: entry.status,
      daysLeft: entry.daysLeft,
    });
  });

  const vendorsList = Object.values(vendorMap).filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.assets.some((a) => a.assetName.toLowerCase().includes(search.toLowerCase()))
  );

  const totalVendors = vendorsList.length;
  const totalContracts = vendorsList.reduce((sum, v) => sum + v.assets.length, 0);
  const activeContracts = amcData.filter(
    (a) => a.status?.toLowerCase().includes("active")
  ).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader
        title="Vendor Service History"
        subtitle="Track vendor relationships, service contract history, and AMC coverage across all maintenance partners"
      />

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <input
          type="text"
          placeholder="Search by vendor name or asset name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:ring-2 focus:ring-[#00133c] focus:outline-none"
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{totalVendors}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Service Vendors</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{totalContracts}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Total Contracts</p>
          </div>
        </Card>
        <Card className="p-4 border border-slate-200 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{activeContracts}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase">Active Contracts</p>
          </div>
        </Card>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-[#00133c] border-blue-100"></div>
        </div>
      ) : vendorsList.length === 0 ? (
        <Card className="p-12 text-center text-slate-400">
          No vendor service history found.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {vendorsList.map((vendor, i) => (
            <Card key={i} className="p-5 border border-slate-200 hover:shadow-md transition">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-violet-50 text-violet-700 flex items-center justify-center">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-md font-bold text-slate-800">{vendor.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                    <Phone className="h-3 w-3" />
                    <span>{vendor.contact}</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded">
                  {vendor.assets.length} contract{vendor.assets.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Service Contracts
                </p>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                  {vendor.assets.map((asset, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between items-start gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-800">{asset.assetName}</div>
                        <div className="text-xs text-slate-400 font-mono">ID: {asset.assetId}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {asset.contractStart} → {asset.contractEnd}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <Badge
                          label={asset.status}
                          tone={
                            asset.status?.toLowerCase().includes("expired")
                              ? "critical"
                              : asset.status?.toLowerCase().includes("expiring")
                              ? "warning"
                              : "success"
                          }
                        />
                        {asset.daysLeft !== undefined && (
                          <div className="text-[10px] text-slate-400 mt-1">
                            {asset.daysLeft > 0 ? `${asset.daysLeft} days left` : "Expired"}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
