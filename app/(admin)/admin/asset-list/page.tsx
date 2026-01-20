"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Eye, Filter, Pencil, QrCode, Trash2, Download } from "lucide-react";

type AssetLocation = {
  district: string;
  block: string;
  location: string;
  statusBreakdown: {
    active: number;
    maintenance: number;
    inStorage: number;
  };
};

type SimpleAsset = {
  id: string;
  name: string;
  type: string;
  category: string;
  location: string;
  status: string;
  value: string;
  quantity?: number;
  level?: "state" | "district" | "block";
  district?: string;
  block?: string;
  locations?: AssetLocation[];
  parentId?: string;
};


type ForwardItem = {
  district: string;
  block: string;
  quantity?: number;
  location?: string;
  source?: string; // "main" or index
};



export default function AssetListPage() {
  const router = useRouter();
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [userLevel, setUserLevel] = useState<"state" | "district" | "block">("state");
  const [userDistrict, setUserDistrict] = useState("");
  const [userBlock, setUserBlock] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [role, setRole] = useState("admin");
  const modalRef = useRef<HTMLDivElement>(null);


  // Filters
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Forwarding & Modals
  const [forwardingId, setForwardingId] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [viewAsset, setViewAsset] = useState<SimpleAsset | null>(null);
  const [editAsset, setEditAsset] = useState<SimpleAsset | null>(null);
  const [editLocationIndex, setEditLocationIndex] = useState(0); // Track which location is being edited
  const [editSuccessMessage, setEditSuccessMessage] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<{ districts: Record<string, string[]> } | null>(null);

  const [forwardingAsset, setForwardingAsset] = useState<SimpleAsset | null>(null);
  const [forwardItems, setForwardItems] = useState<ForwardItem[]>([]);
  const [totalQty, setTotalQty] = useState(0);
  const [locationPopup, setLocationPopup] = useState<AssetLocation[] | null>(null);


  const usedQty = forwardItems.reduce((s, i) => s + (i.quantity ?? 0), 0);
  const remainingQty = totalQty - usedQty;

  const updateItem = (index: number, data: Partial<ForwardItem>) => {
    setForwardItems(items =>
      items.map((it, i) => (i === index ? { ...it, ...data } : it))
    );
  };

  const addMore = () => {
    if (remainingQty <= 0) return;

    setForwardItems(prev => [
      ...prev, // keep existing rows
      { district: "", block: "", quantity: undefined }, // add new empty row
    ]);
  };


  const removeItem = (index: number) => {
    setForwardItems(items => items.filter((_, i) => i !== index));
  };


  const normalizeBase = (): string => {
    const raw =
      process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };

  const backendBase = normalizeBase();

  useEffect(() => {
    if (typeof window !== "undefined" && backendBase) {
      fetch(`${backendBase}/assets/metadata`)
        .then((res) => res.json())
        .then((data) => setMetadata(data))
        .catch((err) => console.error("Failed to load metadata", err));
    }
  }, [backendBase]);

  const districts = metadata ? Object.keys(metadata.districts) : [];
  const blocksByDistrict = metadata ? metadata.districts : {};

  const uniqueTypes = Array.from(new Set(assets.map((a) => a.type))).sort();

  const categoriesForSelectedType = typeFilter
    ? Array.from(new Set(assets.filter((a) => a.type === typeFilter).map((a) => a.category))).sort()
    : [];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const level = (sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel")) as any;
    setUserLevel(level || "state");
    setUserDistrict(sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict") || "");
    setUserBlock(sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock") || "");
    setUserEmail(sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "");
    const r = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    if (r) setRole(r);

    // Read URL params
    const params = new URLSearchParams(window.location.search);
    if (params.get("fromDate")) setFromDate(params.get("fromDate")!);
    if (params.get("toDate")) setToDate(params.get("toDate")!);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setActionMessage(null);
        const url = new URL(`${backendBase}/assets/admin-list`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        if (levelFilter) url.searchParams.set("level", levelFilter);
        if (statusFilter) url.searchParams.set("status", statusFilter);
        if (typeFilter) url.searchParams.set("type", typeFilter);
        if (categoryFilter) url.searchParams.set("category", categoryFilter);
        if (fromDate) url.searchParams.set("fromDate", fromDate);
        if (toDate) url.searchParams.set("toDate", toDate);

        const res = await fetch(url.toString(), {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(userEmail ? { "x-user-email": userEmail } : {}),
            ...(userLevel ? { "x-user-level": userLevel } : {}),
            ...(userDistrict ? { "x-user-district": userDistrict } : {}),
            ...(userBlock ? { "x-user-block": userBlock } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load assets");
        const data = await res.json();
        setAssets(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load assets");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [backendBase, search, levelFilter, statusFilter, typeFilter, categoryFilter, refreshKey, userEmail, userLevel, userDistrict, userBlock, fromDate, toDate]);

  const filteredAssets = assets.filter((asset) => {
    // 1. Check if filters are active
    const hasSearch = search.trim() !== "";
    const hasLocation = levelFilter !== "";
    const hasStatus = statusFilter !== "";
    const hasType = typeFilter !== "";
    const hasCategory = categoryFilter !== "";

    const filtersActive = hasSearch || hasLocation || hasStatus || hasType || hasCategory;

    // 2. Hide "Child" assets (forwarded copies) by default, unless searching/filtering
    if (asset.parentId && !filtersActive) {
      return false;
    }

    const matchesCategory = categoryFilter ? asset.category === categoryFilter : true;
    const matchesType = typeFilter ? asset.type === typeFilter : true;
    const matchesStatus = statusFilter ? asset.status === statusFilter : true;

    return matchesCategory && matchesType && matchesStatus;
  });

  const startForward = (asset: SimpleAsset) => {
    if (userLevel === "block") return;

    const qty = asset.quantity ?? 1;
    // const d = asset.district || userDistrict || districts[0];
    // const b = blocksByDistrict[d]?.[0] || "";

    setTotalQty(qty);
    setForwardingAsset(asset);

    setForwardItems([
      { district: "", block: "", quantity: undefined, source: "main" },
    ]);
  };

  const confirmForward = async () => {
    if (!backendBase || !forwardingAsset) return;

    try {
      const payload = {
        forwards: forwardItems.map((f) => ({
          district: f.district,
          block: f.block,
          quantity: f.quantity,
          source: f.source || "main",
          location: f.location
        })),
        // toDistrict/toBlock are redundant if forwards array is used, 
        // but backend logic handles it.
      };

      const res = await fetch(
        `${backendBase}/assets/${encodeURIComponent(forwardingAsset.id)}/forward`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(userEmail ? { "x-user-email": userEmail } : {}),
            ...(userLevel ? { "x-user-level": userLevel } : {}),
            ...(userDistrict ? { "x-user-district": userDistrict } : {}),
            ...(userBlock ? { "x-user-block": userBlock } : {}),
          },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        alert(err.message || "Failed to forward asset");
        return;
      }

      await res.json();
      setActionMessage("Asset forwarded successfully");
      setTimeout(() => setActionMessage(null), 3000);
      setForwardingAsset(null);
      setRefreshKey((k) => k + 1); // Reload list
    } catch (err) {
      console.error(err);
      alert("An error occurred while forwarding");
    }
  };



  const saveAsset = async (asset: SimpleAsset) => {
    try {
      // Recalculate total quantity from locations if available
      let totalQty = asset.quantity;
      if (asset.locations && asset.locations.length > 0) {
        totalQty = asset.locations.reduce((sum, loc) =>
          sum + (loc.statusBreakdown.active + loc.statusBreakdown.maintenance + loc.statusBreakdown.inStorage), 0
        );
      }

      // Update the asset object with recalculated quantity
      const assetToSave = { ...asset, quantity: totalQty };

      if (!assetToSave.name?.trim() || !assetToSave.type?.trim() || !assetToSave.category?.trim() || !assetToSave.location?.trim()) {
        setError("Name, Type, Category, and Location are required.");
        return;
      }
      if (!String(assetToSave.value || "").trim()) {
        setError("Asset value is required.");
        return;
      }
      if (!assetToSave.quantity || assetToSave.quantity <= 0) {
        setError("Quantity must be at least 1.");
        return;
      }
      const res = await fetch(`${backendBase}/assets/admin-list/${encodeURIComponent(assetToSave.id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(userEmail ? { "x-user-email": userEmail } : {}),
        },
        body: JSON.stringify({
          ...assetToSave,
          quantity: Number(assetToSave.quantity) || 1,
          value: assetToSave.value,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Update failed");
      }

      setEditSuccessMessage("Changes Saved Successfully");
      setRefreshKey((k) => k + 1);

      // Close modal after delay to show message
      setTimeout(() => {
        setEditSuccessMessage(null);
        setEditAsset(null);
      }, 1500);

      setActionMessage("Asset updated");
    } catch (err: any) {
      setError(err.message || "Failed to update asset");
    }
  };

  const deleteAsset = async (asset: SimpleAsset) => {
    if (!confirm(`Delete ${asset.name}? This action cannot be undone.`)) return;
    try {
      const res = await fetch(`${backendBase}/assets/admin-list/${encodeURIComponent(asset.id)}`, {
        method: "DELETE",
        headers: { ...(userEmail ? { "x-user-email": userEmail } : {}) },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      setActionMessage("Asset deleted");
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setError(err.message || "Failed to delete asset");
    }
  };

  const formatValue = (val: string) => (val?.startsWith("₹") ? val : `₹${val || "0"}`);

  // Client-side CSV Export - Downloads directly to user's Downloads folder
  const exportCsv = () => {
    const headers = [
      "Name",
      "Type",
      "Category",
      "Location",
      "Level",
      "District",
      "Block",
      "Status",
      "Value per Unit",
      "Quantity",
      "Total Value"
    ];

    const rows = filteredAssets.map((a) => {
      const unitValue = parseFloat((a.value || "0").replace(/[^0-9.]/g, "")) || 0;
      const qty = a.quantity ?? 1;
      const totalValue = unitValue * qty;

      return [
        a.name || "",
        a.type || "",
        a.category || "",
        a.location || "",
        a.level || "state",
        a.district || "",
        a.block || "",
        a.status || "",
        a.value || "₹0",
        qty,
        totalValue > 0 ? `₹${totalValue.toFixed(2)}` : "₹0"
      ];
    });

    // Build CSV content
    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      const escapedRow = row.map((field) =>
        `"${String(field).replace(/"/g, '""')}"`
      );
      csvContent += escapedRow.join(",") + "\n";
    });

    // Create and trigger download
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `asset-list-report-${new Date().toISOString().split("T")[0]}.csv`;
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!forwardingAsset) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setForwardingAsset(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [forwardingAsset]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Asset List"
        subtitle="Manage and track all organizational assets"
        backHref="/admin/dashboard"
        actions={
          role !== "auditor" ? (
            <Link
              href="/admin/add-asset"
              className="flex items-center gap-2 rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
            >
              <span>+ Add Asset</span>
            </Link>
          ) : undefined
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="w-full rounded-full border border-slate-200 px-4 py-2 text-sm md:flex-1"
              placeholder="Search assets by name, ID, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>

            {/* Export Button - Downloads CSV to user's Downloads folder */}
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Download className="h-4 w-4" />
              Export
            </button>
          </div>

          {showFilters && (
            <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Level</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                >
                  <option value="">All Levels</option>
                  <option value="state">State</option>
                  <option value="district">District</option>
                  <option value="block">Block</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Status</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="In Storage">In Storage</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Type</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setCategoryFilter("");
                  }}
                >
                  <option value="">All Types</option>
                  {uniqueTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Category</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  disabled={!typeFilter}
                >
                  <option value="">{typeFilter ? "All Categories" : "Select Type first"}</option>
                  {categoriesForSelectedType.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={() => {
                    setLevelFilter("");
                    setStatusFilter("");
                    setTypeFilter("");
                    setCategoryFilter("");
                  }}
                  className="w-full rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  Clear All
                </button>
              </div>

            </div>
          )}


          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">
              All Assets ({filteredAssets.length})
            </p>
            <Link
              href="/admin/scan-asset"
              className="inline-flex items-center gap-2 rounded-lg border border-[#00133c] px-3 py-2 text-sm font-semibold text-[#00133c] hover:bg-[#00133c]/5"
            >
              <QrCode className="h-4 w-4" />
              Scan QR
            </Link>
          </div>
        </div>

        {actionMessage && <p className="mt-2 text-xs text-emerald-600">{actionMessage}</p>}
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2">Level</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Value</th>
                <th className="px-2 py-2">Quantity</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={9} className="px-2 py-8 text-center text-slate-500">
                    Loading assets...
                  </td>
                </tr>
              )}
              {!loading && filteredAssets.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-2 py-8 text-center text-slate-500">
                    No assets found matching your filters.
                  </td>
                </tr>
              )}
              {!loading &&
                filteredAssets.map((asset) => (
                  <tr key={asset.id} className="text-slate-800">
                    <td className="px-2 py-3 font-semibold">{asset.name}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.type}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.category}</td>
                    <td className="px-2 py-2 text-slate-600">
                      {asset.locations && asset.locations.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setLocationPopup(asset.locations!)}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-100 border border-blue-200 transition-colors"
                        >
                          Multiple Locations ({asset.locations.length})
                        </button>
                      ) : (
                        <span>{asset.locations?.[0]?.location || asset.location}</span>
                      )}
                    </td>

                    <td className="px-2 py-2 text-slate-600">
                      {(() => {
                        const locs = asset.locations || [];
                        if (locs.length <= 1) {
                          return (
                            <div className="flex flex-col text-xs">
                              <span className="font-semibold capitalize">{asset.level || "state"}</span>
                              {asset.district && <span>District: {asset.district}</span>}
                              {asset.block && <span>Block: {asset.block}</span>}
                            </div>
                          );
                        }

                        const tooltip = locs.map(x =>
                          `${x.district} - ${x.block}: ${x.location}`
                        ).join("\n");

                        return (
                          <div title={tooltip} className="cursor-help decoration-dashed underline decoration-slate-300 underline-offset-2 flex flex-col text-xs">
                            <span className="font-semibold text-blue-600">Mixed Levels</span>
                            <span className="text-[10px] text-slate-500">Hover for details</span>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-2 py-2">
                      <Badge
                        label={asset.status.toLowerCase()}
                        tone={asset.status === "Maintenance" ? "high" : "low"}
                      />
                    </td>
                    <td className="px-2 py-2 text-slate-900">{formatValue(asset.value)}</td>
                    <td className="px-2 py-2 text-slate-900">
                      {(() => {
                        const total = asset.quantity ?? 0;
                        const tooltip = (asset.locations || []).map(l =>
                          `${l.district} - ${l.block}: ${l.statusBreakdown.active + l.statusBreakdown.maintenance + l.statusBreakdown.inStorage} (A:${l.statusBreakdown.active}/M:${l.statusBreakdown.maintenance}/S:${l.statusBreakdown.inStorage})`
                        ).join("\n");

                        return (
                          <div title={tooltip} className="cursor-help decoration-dashed underline decoration-slate-300 underline-offset-2">
                            {total}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-2 whitespace-nowrap text-[#00133c] overflow-x-auto">
                        <button aria-label="View" onClick={() => setViewAsset(asset)}>
                          <Eye className="h-4 w-4" />
                        </button>
                        {role !== "auditor" && (
                          <>
                            <button aria-label="Edit" onClick={() => setEditAsset(asset)}>
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              aria-label="Delete"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => deleteAsset(asset)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <Link
                          href={`/admin/movement-history?assetId=${encodeURIComponent(asset.id)}`}
                          className="rounded-md bg-[#00133c]/10 px-2 py-1 text-xs font-semibold text-[#00133c] hover:bg-[#00133c]/20"
                        >
                          History
                        </Link>
                        {role !== "auditor" && (
                          <button
                            aria-label="Forward"
                            disabled={userLevel === "block"}
                            onClick={() => startForward(asset)}
                            className={`rounded-md px-2 py-1 text-xs font-semibold ${userLevel === "block"
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                              : "bg-[#00133c]/10 text-[#00133c] hover:bg-[#00133c]/20"
                              }`}
                            title={userLevel === "block" ? "Forwarding not allowed at block level" : "Forward asset"}
                          >
                            Forward to
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Forwarding Modal */}
      {forwardingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div ref={modalRef} className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Forward Asset</h3>

            <div className="space-y-6">
              {forwardItems.map((item, index) => {
                // Calculate Availability Logic for this row
                const source = item.source || "main";
                const isMain = source === "main";

                let maxQty = 0;
                let locLabel = "";

                if (isMain) {
                  // Assume index 0 is main if using "main" key? Or map "main" to 0.
                  // For simplicity, let's say "main" = source index 0.
                  const fLoc = forwardingAsset.locations?.[0];
                  if (fLoc) {
                    maxQty = fLoc.statusBreakdown.active || 0;
                    locLabel = `${fLoc.location || ""} (${fLoc.district}-${fLoc.block})`;
                  }
                } else {
                  const locIdx = parseInt(source, 10);
                  const fLoc = forwardingAsset.locations?.[locIdx];
                  if (fLoc) {
                    maxQty = fLoc.statusBreakdown.active || 0;
                    locLabel = `${fLoc.location || ""} (${fLoc.district}-${fLoc.block})`;
                  }
                }

                // Calculate used quantity for this source across all rows
                const usedForSource = forwardItems
                  .filter(i => (i.source || "main") === source)
                  .reduce((sum, i) => sum + (i.quantity || 0), 0);

                const remainingForSource = maxQty - usedForSource;
                // Note: remainingForSource calculates global remaining. 
                // If we want "Remaining after this row", it's complex. 
                // Let's show "Available at Source: X | Remaining: Y" (Global)

                return (
                  <div key={index} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 relative group">
                    <div className="flex flex-col gap-4">

                      {/* Row Header / FROM Selection */}
                      <div className="flex items-center gap-4 border-b border-slate-200 pb-3 mb-1">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider min-w-[40px]">From</span>

                        {forwardingAsset.locations && forwardingAsset.locations.length > 0 ? (
                          <div className="flex-1">
                            <select
                              value={item.source || "main"}
                              onChange={(e) => updateItem(index, { source: e.target.value })}
                              className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            >
                              {forwardingAsset.locations.map((loc, i) => (
                                <option key={i} value={i.toString()}>
                                  {loc.district} - {loc.block} {loc.location ? `(${loc.location})` : ""} — (Qty: {loc.statusBreakdown.active})
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="flex-1 text-sm font-semibold text-slate-800">
                            Main Location <span className="text-slate-500 font-normal ml-2">(Qty: {maxQty})</span>
                          </div>
                        )}

                        {forwardItems.length > 1 && (
                          <button
                            onClick={() => removeItem(index)}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded transition"
                          >
                            Remove Row
                          </button>
                        )}
                      </div>

                      {/* TO Fields */}
                      <div className="flex items-start gap-4">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider min-w-[40px] pt-2">To</span>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 flex-1">
                          <select
                            value={item.district}
                            onChange={(e) => updateItem(index, { district: e.target.value, block: "" })}
                            className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500/20"
                          >
                            <option value="">Select District</option>
                            {districts.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>

                          <select
                            value={item.block}
                            onChange={(e) => updateItem(index, { block: e.target.value })}
                            className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-400"
                            disabled={!item.district}
                          >
                            <option value="">Select Block</option>
                            {(blocksByDistrict[item.district] || []).map(b => <option key={b} value={b}>{b}</option>)}
                          </select>

                          <input
                            type="text"
                            placeholder="Enter location"
                            value={item.location ?? ""}
                            onChange={(e) =>
                              updateItem(index, {
                                location: e.target.value
                              })
                            } className="border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500/20"
                          />

                          <input
                            type="number"
                            min={1}
                            // max={maxQty} // Allow user to type, show error if invalid
                            placeholder="Quantity"
                            value={item.quantity ?? ""}
                            onChange={(e) => updateItem(index, { quantity: e.target.value === "" ? undefined : Number(e.target.value) })}
                            className={`border rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500/20 ${(item.quantity || 0) > maxQty ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-300"
                              }`}
                          />
                        </div>
                      </div>

                      {/* Quantity Stats Line */}
                      <div className="pl-[56px] flex items-center gap-4 text-xs">
                        <span className={`font-medium ${remainingForSource < 0 ? "text-rose-600" : "text-emerald-600"}`}>
                          Remaining for Source: {remainingForSource}
                        </span>
                        <span className="text-slate-400">|</span>
                        <span className="text-slate-500">
                          Total Available: {maxQty}
                        </span>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex justify-between gap-4 pt-4 border-t border-slate-100">
              <button
                onClick={addMore}
                className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:border-slate-400 transition"
              >
                + Add Row
              </button>

              <div className="flex gap-3">
                <button
                  onClick={() => setForwardingAsset(null)}
                  className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmForward}
                  // Disable if any calculation is invalid (negative remaining)
                  // We need to check GLOBAL validity
                  disabled={(() => {
                    // Quick verification of all sources
                    const usage: Record<string, number> = {};
                    for (const i of forwardItems) {
                      const s = i.source || "main";
                      usage[s] = (usage[s] || 0) + (i.quantity || 0);
                    }
                    // Check against limits
                    if (usage["main"] > (forwardingAsset.quantity || 0)) return true;
                    const fLocs = forwardingAsset.locations || [];
                    for (const k of Object.keys(usage)) {
                      // if (k === "main") continue; // "main" is just index 0 or derived
                      const idx = parseInt(k, 10);
                      if (isNaN(idx)) continue;
                      if (usage[k] > (fLocs[idx]?.statusBreakdown.active || 0)) return true;
                    }
                    return false;
                  })()}
                  className="rounded-lg bg-[#00133c] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/20 hover:bg-[#00133c]/90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Confirm Forward
                </button>
              </div>
            </div>

            {/* Global Error/Warning Message if needed */}
            {/* <p className="text-xs text-center mt-2 text-slate-400">Make sure all remaining quantities are non-negative.</p> */}

          </div>
        </div>
      )}




      {/* View Asset Modal */}
      {viewAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Asset Details</h3>
              <button className="text-sm text-slate-600" onClick={() => setViewAsset(null)}>
                Close
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p className="font-semibold">{viewAsset.name}</p>
              <p>ID: {viewAsset.id}</p>
              <p>Type: {viewAsset.type}</p>
              <p>Category: {viewAsset.category}</p>
              <p>Location: {viewAsset.location}</p>
              <p>Level: {viewAsset.level || "state"}</p>
              {viewAsset.district && <p>District: {viewAsset.district}</p>}
              {viewAsset.block && <p>Block: {viewAsset.block}</p>}
              <p>Status: {viewAsset.status}</p>
              <p>Quantity: {viewAsset.quantity ?? 1}</p>
              <p>Value per Unit: {formatValue(viewAsset.value)}</p>
              <p>Total Value: {(() => {
                const v = parseFloat((viewAsset.value || "").replace(/[^0-9.]/g, "") || "0");
                const q = viewAsset.quantity ?? 1;
                const t = v * q;
                return t > 0 ? `₹${t.toFixed(2)}` : "₹0";
              })()}</p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Asset Modal */}
      {editAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Edit Asset</h3>
              <button className="text-sm text-slate-600" onClick={() => setEditAsset(null)}>
                Close
              </button>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-slate-800">Name</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={editAsset.name}
                  onChange={(e) => setEditAsset({ ...editAsset, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-800">Type</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={editAsset.type}
                  onChange={(e) => setEditAsset({ ...editAsset, type: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-800">Category</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={editAsset.category}
                  onChange={(e) => setEditAsset({ ...editAsset, category: e.target.value })}
                />
              </div>
              <div className="md:col-span-2 space-y-4">
                {/* Location Selection Dropdown */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Select Location to Edit</label>
                  <div className="flex gap-2">
                    <select
                      className="flex-1 text-sm border-slate-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      value={editLocationIndex}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "new") {
                          const newLoc: AssetLocation = {
                            district: districts[0] || "",
                            block: "",
                            location: "New Location",
                            statusBreakdown: { active: 0, maintenance: 0, inStorage: 0 }
                          };
                          const newLocs = [...(editAsset.locations || []), newLoc];
                          setEditAsset({ ...editAsset, locations: newLocs });
                          setEditLocationIndex(newLocs.length - 1);
                        } else {
                          setEditLocationIndex(Number(val));
                        }
                      }}
                    >
                      {editAsset.locations?.map((l, i) => (
                        <option key={i} value={i}>{l.district} - {l.block} ({l.location})</option>
                      ))}
                      <option value="new">+ Add New Location</option>
                    </select>
                    {editAsset.locations && editAsset.locations.length > 1 && (
                      <button
                        onClick={() => {
                          if (!confirm("Remove this location?")) return;
                          const newLocs = editAsset.locations!.filter((_, i) => i !== editLocationIndex);
                          setEditAsset({ ...editAsset, locations: newLocs });
                          setEditLocationIndex(0);
                        }}
                        className="text-rose-600 hover:bg-rose-50 px-2 rounded"
                        title="Remove Location"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Fields for Selected Location */}
                {editAsset.locations && editAsset.locations[editLocationIndex] && (
                  <div className="grid gap-3 md:grid-cols-2 p-1">
                    <div>
                      <label className="text-xs font-semibold text-slate-600">District</label>
                      <select
                        className="w-full rounded border-slate-300 text-sm"
                        value={editAsset.locations[editLocationIndex].district}
                        onChange={(e) => {
                          const newLocs = [...editAsset.locations!];
                          newLocs[editLocationIndex] = { ...newLocs[editLocationIndex], district: e.target.value, block: "" };
                          setEditAsset({ ...editAsset, locations: newLocs });
                        }}
                      >
                        {districts.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600">Block</label>
                      <select
                        className="w-full rounded border-slate-300 text-sm"
                        value={editAsset.locations[editLocationIndex].block}
                        onChange={(e) => {
                          const newLocs = [...editAsset.locations!];
                          newLocs[editLocationIndex] = { ...newLocs[editLocationIndex], block: e.target.value };
                          setEditAsset({ ...editAsset, locations: newLocs });
                        }}
                      >
                        <option value="">Select Block</option>
                        {(blocksByDistrict[editAsset.locations[editLocationIndex].district] || []).map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-semibold text-slate-600">Specific Location Name</label>
                      <input
                        className="w-full rounded border-slate-300 text-sm"
                        value={editAsset.locations[editLocationIndex].location}
                        onChange={(e) => {
                          const newLocs = [...editAsset.locations!];
                          newLocs[editLocationIndex] = { ...newLocs[editLocationIndex], location: e.target.value };
                          setEditAsset({ ...editAsset, locations: newLocs });
                        }}
                      />
                    </div>

                    <div className="md:col-span-2 border-t pt-2 mt-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">Status Breakdown</label>
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        <div>
                          <label className="text-[10px] uppercase font-bold text-emerald-600">Active</label>
                          <input
                            type="number" min={0}
                            className="w-full rounded border-slate-300 text-sm"
                            value={editAsset.locations[editLocationIndex].statusBreakdown.active}
                            onChange={(e) => {
                              const newLocs = [...editAsset.locations!];
                              newLocs[editLocationIndex].statusBreakdown.active = Number(e.target.value);
                              setEditAsset({ ...editAsset, quantity: undefined, locations: newLocs }); // quantity auto-calc on save
                            }}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold text-amber-600">Maintenance</label>
                          <input
                            type="number" min={0}
                            className="w-full rounded border-slate-300 text-sm"
                            value={editAsset.locations[editLocationIndex].statusBreakdown.maintenance}
                            onChange={(e) => {
                              const newLocs = [...editAsset.locations!];
                              newLocs[editLocationIndex].statusBreakdown.maintenance = Number(e.target.value);
                              setEditAsset({ ...editAsset, quantity: undefined, locations: newLocs });
                            }}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] uppercase font-bold text-slate-500">In Storage</label>
                          <input
                            type="number" min={0}
                            className="w-full rounded border-slate-300 text-sm"
                            value={editAsset.locations[editLocationIndex].statusBreakdown.inStorage}
                            onChange={(e) => {
                              const newLocs = [...editAsset.locations!];
                              newLocs[editLocationIndex].statusBreakdown.inStorage = Number(e.target.value);
                              setEditAsset({ ...editAsset, quantity: undefined, locations: newLocs });
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {editSuccessMessage && (
              <div className="mt-3 text-center text-sm font-semibold text-emerald-600 bg-emerald-50 py-1 rounded">
                {editSuccessMessage}
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                onClick={() => setEditAsset(null)}
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white"
                onClick={() => saveAsset(editAsset)}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Location Popup Modal - Moved to root */}
      {
        locationPopup && (
          <LocationSearchModal
            locations={locationPopup}
            onClose={() => setLocationPopup(null)}
          />
        )
      }
    </div >
  );
}

function LocationSearchModal({ locations, onClose }: { locations: AssetLocation[], onClose: () => void }) {
  const [query, setQuery] = useState("");

  const filtered = locations.filter(loc =>
    loc.district.toLowerCase().includes(query.toLowerCase()) ||
    loc.block.toLowerCase().includes(query.toLowerCase()) ||
    (loc.location || "").toLowerCase().includes(query.toLowerCase()) ||
    String(loc.statusBreakdown.active + loc.statusBreakdown.maintenance + loc.statusBreakdown.inStorage).includes(query)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-lg font-bold text-slate-800">
            All Locations
          </h3>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="mb-4">
          <input
            type="text"
            placeholder="Search by district, block, location or quantity..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="text-center text-slate-500 py-4">No locations found.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-slate-50 font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-2 border-b">Location</th>
                    <th className="px-4 py-2 border-b text-right">Quantity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((loc, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">{loc.district} – {loc.block}</div>
                        {loc.location && <div className="text-xs text-slate-500">{loc.location}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-700">
                        {loc.statusBreakdown.active + loc.statusBreakdown.maintenance + loc.statusBreakdown.inStorage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="pt-4 mt-2 border-t flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}