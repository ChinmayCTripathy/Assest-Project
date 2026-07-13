"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { DateInput } from "@/app/components/DateInput";
import { formatINR } from "@/app/lib/formatters";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import { X, UploadCloud, Eye, Pencil, Trash2 } from "lucide-react";
import ImportModal from "@/app/components/ImportModal";
import { formatDateDMY } from "@/app/lib/formatters";
import autoTable from "jspdf-autotable";
import AssetDetailModal from "@/app/components/AssetDetailModal";



type ScheduleEntry = {
  id: string;
  assetId: string;
  assetName?: string;
  date: string;
  priority: string;
  notes: string;
  createdBy?: string;
  status?: string;
  cancelReason?: string;
};

export default function AmcListPage() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [activeTab, setActiveTab] = useState<"amc" | "schedule">("amc");
  const [scheduleEdit, setScheduleEdit] = useState<ScheduleEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [amcList, setAmcList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [detailAsset, setDetailAsset] = useState<any | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [renewEnd, setRenewEnd] = useState("");
  const [renewCost, setRenewCost] = useState("");

  const [scheduleSearchQuery, setScheduleSearchQuery] = useState("");
  const [scheduleStatusFilter, setScheduleStatusFilter] = useState("");
  const [scheduleFromDate, setScheduleFromDate] = useState("");
  const [scheduleToDate, setScheduleToDate] = useState("");
  const [showScheduleFilters, setShowScheduleFilters] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedScheduleEntry, setSelectedScheduleEntry] = useState<ScheduleEntry | null>(null);
  const [showAddAmc, setShowAddAmc] = useState(false);
  const [newAmc, setNewAmc] = useState({
    asset: "", assetId: "", vendor: "", contact: "", vendorAddress: "",  // new
    vendorGST: "", cost: "", start: "", end: ""
  });
  const [isEditing, setIsEditing] = useState(false);
  const [addAmcError, setAddAmcError] = useState<string | null>(null);
  const [renewError, setRenewError] = useState<string | null>(null);
  const [allAssets, setAllAssets] = useState<any[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isIdLocked, setIsIdLocked] = useState(false);
  const [role, setRole] = useState("admin");
  const [showImport, setShowImport] = useState(false);
  const detailModalRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [vendorDetail, setVendorDetail] = useState<any | null>(null);
  const [renewStart, setRenewStart] = useState("");


  const handleRenew = async () => {
    try {
      const res = await fetch(`${base}/maintenance/amc/${detailAsset.asset}/renew`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "x-user-email": sessionStorage.getItem("userEmail") || "",
          "Authorization": `Bearer ${sessionStorage.getItem("token") || localStorage.getItem("token") || ""}`
        },
        body: JSON.stringify({
          startDate: renewStart,
          endDate: renewEnd,
          cost: renewCost
        })
      });

      if (res.ok) {
        alert("Renewed Successfully");

        // ✅ localStorage me store karo (New Renew filter ke liye)
        const renewed = JSON.parse(localStorage.getItem("newRenewAssets") || "[]");

        if (!renewed.includes(detailAsset.asset)) {
          renewed.push(detailAsset.asset);
          localStorage.setItem("newRenewAssets", JSON.stringify(renewed));
        }

        window.location.reload();
      } else {
        alert("Renewal failed");
      }

    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    }
  };


  const capitalizeFirst = (value?: string) => {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const cleanText = (value: unknown): string => {
    if (!value) return "-";

    return String(value)
      .replace(/[₹]/g, "")                 // remove rupee symbol
      .replace(/[^\x00-\x7F]/g, "")        // remove any unsupported unicode
      .replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]/g, "")       // remove superscripts
      .trim();
  };


  const downloadExcel = () => {
    // AMC sheet
    const amcSheetData = amcList.map((amc, index) => ({
      "S.No": index + 1,
      "Asset Name": amc.asset,
      "Asset ID": amc.assetId,
      "Vendor": amc.vendor,
      "Start Date": formatDateDMY(amc.start),
      "End Date": formatDateDMY(amc.end),
      "Days Left": amc.daysLeft,
      "Annual Cost": amc.cost,
      "Status": amc.status,
    }));

    // Schedule sheet
    const scheduleSheetData = schedule.map((s, index) => ({
      "S.No": index + 1,
      "Asset ID": s.assetId,
      "Asset Name": s.assetName,
      "Service Date": s.date,
      "Priority": s.priority,
      "Notes": s.notes,
      "Created By": s.createdBy,
    }));

    const workbook = XLSX.utils.book_new();

    const amcSheet = XLSX.utils.json_to_sheet(amcSheetData);
    const scheduleSheet = XLSX.utils.json_to_sheet(scheduleSheetData);

    XLSX.utils.book_append_sheet(workbook, amcSheet, "AMC List");
    XLSX.utils.book_append_sheet(workbook, scheduleSheet, "Scheduled Services");

    XLSX.writeFile(workbook, "AMC_And_Scheduled_Services.xlsx");
  };

  const downloadAmcPdf = () => {
    if (!detailAsset) return;

    const doc = new jsPDF("portrait", "mm", "a4");

    /* ================= TITLE ================= */
    // Centered at the top, just like the image
    doc.setFont("helvetica", "normal"); // Image uses a clean, non-bold weight for title
    doc.setFontSize(22);
    doc.text("AMC Details", 105, 30, { align: "center" });

    /* ================= LAYOUT SETTINGS ================= */
    let y = 50;
    const startX = 20;   // Margin from the left
    const lineGap = 10;  // Spacing between lines
    doc.setFontSize(14); // Font size looks to be around 14pt

    // Modified helper to match the image's "Label: Value" inline style
    const drawLine = (label: string, value: string) => {
      doc.setFont("helvetica", "normal");

      // We concatenate the string to keep the natural spacing seen in the image
      const fullText = `${label} ${value}`;
      doc.text(fullText, startX, y);

      y += lineGap;
    };

    /* ================= DATA ================= */
    drawLine("Asset:", detailAsset.asset);
    drawLine("Vendor:", detailAsset.vendor);
    drawLine("Contact:", detailAsset.contact || "N/A");
    drawLine("Start Date:", formatDateDMY(detailAsset.start));
    drawLine("End Date:", formatDateDMY(detailAsset.end));

    // Formatting currency to match the '1 20, 000' style if needed, 
    // though standard locale is usually preferred.
    const annualCost = Number(detailAsset.cost || 0).toLocaleString("en-IN");
    drawLine("Annual Cost:", annualCost);

    drawLine("Status:", detailAsset.status);
    drawLine("Days Left:", `${detailAsset.daysLeft} days`);

    /* ================= SAVE ================= */
    doc.save(`AMC_Details_${detailAsset.asset}.pdf`);
  };

  // 1. Filtered AMC list
  const filteredAmc = useMemo(() => {

    // ✅ get renewed asset ids from localStorage
    const renewedAssets = JSON.parse(
      localStorage.getItem("newRenewAssets") || "[]"
    );

    return amcList.filter((amc) => {

      const matchesSearch = !searchQuery.trim()
        ? true
        : (amc.asset || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (amc.assetId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (amc.vendor || "").toLowerCase().includes(searchQuery.toLowerCase());

      // ✅ UPDATED STATUS FILTER
      const statusMatch = statusFilter
        ? statusFilter === "active"
          ? amc.status.includes("active")
          : statusFilter === "expiring"
            ? amc.status.includes("expiring")
            : statusFilter === "expired"
              ? amc.status.includes("expired")
              : statusFilter === "newRenew"
                ? renewedAssets.includes(amc.asset)   // ⭐ NEW CONDITION
                : true
        : true;

      const startOk = fromDate
        ? new Date(amc.start).getTime() >= new Date(fromDate).getTime()
        : true;

      const endOk = toDate
        ? new Date(amc.end).getTime() <= new Date(toDate).getTime()
        : true;

      return matchesSearch && statusMatch && startOk && endOk;
    });

  }, [amcList, searchQuery, statusFilter, fromDate, toDate]);


  // 2. Pagination variables
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredAmc.length / itemsPerPage);

  const paginatedAmc = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAmc.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAmc, currentPage]);

  const [currentSchedulePage, setCurrentSchedulePage] = useState(1);
  const SCHEDULES_PER_PAGE = 10;

  // Filter schedule based on schedule filters
  const filteredSchedule = useMemo(() => {
    return schedule.filter((s) => {
      const q = scheduleSearchQuery.trim().toLowerCase();
      const matchesSearch = !q
        ? true
        : (s.assetName || "").toLowerCase().includes(q) ||
          (s.assetId || "").toLowerCase().includes(q) ||
          (s.priority || "").toLowerCase().includes(q) ||
          (s.notes || "").toLowerCase().includes(q);

      const status = s.status || "Pending";
      const matchesStatus = !scheduleStatusFilter
        ? true
        : status.toLowerCase() === scheduleStatusFilter.toLowerCase();

      const startOk = scheduleFromDate
        ? new Date(s.date).getTime() >= new Date(scheduleFromDate).getTime()
        : true;

      const endOk = scheduleToDate
        ? new Date(s.date).getTime() <= new Date(scheduleToDate).getTime()
        : true;

      return matchesSearch && matchesStatus && startOk && endOk;
    });
  }, [schedule, scheduleSearchQuery, scheduleStatusFilter, scheduleFromDate, scheduleToDate]);

  // Calculate total pages based on filtered list
  const totalSchedulePages = Math.ceil(filteredSchedule.length / SCHEDULES_PER_PAGE);

  // Get paginated schedule entries from filtered list
  const paginatedSchedule = useMemo(() => {
    const startIndex = (currentSchedulePage - 1) * SCHEDULES_PER_PAGE;
    return filteredSchedule.slice(startIndex, startIndex + SCHEDULES_PER_PAGE);
  }, [filteredSchedule, currentSchedulePage]);


  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setRole(sessionStorage.getItem("userRole") || "admin");
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, fromDate, toDate]);


  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const headers = {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        };

        const amcRes = await fetch(`${base}/maintenance/amc`, { headers });
        if (!amcRes.ok) throw new Error("Failed to load AMCs");
        const amcData = await amcRes.json();
        setAmcList(amcData || []);

        const res = await fetch(`${base}/maintenance/schedule`, { headers });
        if (!res.ok) throw new Error("Failed to load schedule");
        const data = await res.json();
        setSchedule(data || []);

        const assetRes = await fetch(`${base}/assets?pageSize=1000`, { headers });
        if (assetRes.ok) {
          const assetData = await assetRes.json();
          const assetsRaw = Array.isArray(assetData) ? assetData : assetData.data || [];

          // Normalize API response (snake_case) to frontend expected format
          const assets = assetsRaw.map((a: any) => ({
            ...a,
            id: a.id || a.asset_id,
            name: a.name || a.asset_name,
            location: a.location || a.location_name
          }));
          setAllAssets(assets);
        }
      } catch (err: any) {
        setError(err.message || "Failed to load schedule");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base]);

  const globalSummary = useMemo(() => ({
    total: amcList.length,
    active: amcList.filter(a => a.status.includes("active")).length,
    expiring: amcList.filter(a => a.status.includes("expiring")).length,
    expired: amcList.filter(a => a.status.includes("expired")).length,
  }), [amcList]);

  const summary = [
    { label: "Total AMCs", value: globalSummary.total },
    { label: "Active Contracts", value: globalSummary.active },
    { label: "Expiring Soon", value: globalSummary.expiring, helper: "<30 days" },
    { label: "Expired", value: globalSummary.expired },
  ];

  const handleAssetNameChange = (val: string) => {
    setNewAmc(prev => ({ ...prev, asset: val }));

    if (val.trim()) {
      const existingAmcIds = new Set(amcList.map(a => a.assetId));
      const existingAmcNames = new Set(amcList.map(a => a.asset));

      const matches = allAssets.filter(a => {
        const nameMatch = a.name && a.name.toLowerCase().includes(val.toLowerCase());
        const notHasAmc = !existingAmcIds.has(a.id) && !existingAmcNames.has(a.name);
        return nameMatch && notHasAmc;
      });
      setFilteredAssets(matches);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }

    setIsIdLocked(false);
  };

  const handleAssetSelect = (asset: any) => {
    setNewAmc(prev => ({ ...prev, asset: asset.name, assetId: asset.id }));
    setIsIdLocked(true);
    setShowSuggestions(false);
  };

  const handleAssetIdChange = (val: string) => {
    setNewAmc(prev => ({ ...prev, assetId: val }));

    if (!newAmc.asset.trim()) {
      const match = allAssets.find(a => a.id === val);
      if (match) {
        setNewAmc(prev => ({ ...prev, asset: match.name, assetId: val }));
      }
    }
  };

  const handleRemoveAmc = async (assetId: string) => {
    if (!confirm("Are you sure you want to remove this AMC?")) return;
    try {
      const res = await fetch(`${base}/maintenance/amc/${assetId}`, {
        method: "DELETE",
        headers: {
          "ngrok-skip-browser-warning": "true",
          "x-user-email": sessionStorage.getItem("userEmail") || "",
          "Authorization": `Bearer ${sessionStorage.getItem("token") || localStorage.getItem("token") || ""}`
        }
      });
      if (!res.ok) throw new Error("Failed to delete");

      setAmcList(prev => prev.filter(a => a.assetId !== assetId));
    } catch (err) {
      alert("Failed to remove AMC");
    }
  };

  const handleEditSchedule = (s: ScheduleEntry) => {
    setScheduleEdit(s);
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm("Are you sure you want to delete this schedule?")) return;
    try {
      const res = await fetch(`${base}/maintenance/schedule/${id}`, {
        method: "DELETE",
        headers: {
          "ngrok-skip-browser-warning": "true",
          "x-user-email": sessionStorage.getItem("userEmail") || "",
          "Authorization": `Bearer ${sessionStorage.getItem("token") || localStorage.getItem("token") || ""}`
        }
      });
      if (!res.ok) throw new Error("Failed to delete");
      setSchedule(prev => prev.filter(s => s.id !== id));
    } catch (err: any) {
      alert("Failed to delete schedule: " + err.message);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (detailModalRef.current && !detailModalRef.current.contains(event.target as Node)) {
        setDetailAsset(null);
      }
    }
    if (detailAsset) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [detailAsset]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <PageHeader
          title="AMC List"
          subtitle="Annual Maintenance Contracts of Assets"
          backHref="/admin/dashboard"
        />

        {/* Group the buttons together in a flex container */}
        <div className="flex items-center gap-3 md:mt-6">
          <button
            onClick={downloadExcel}
            className="whitespace-nowrap rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition flex items-center gap-2"
          >
            <span>⬇</span> Download Excel
          </button>

          {role !== "auditor" && (
            <button
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              <UploadCloud className="h-4 w-4" />
              Import Data
            </button>
          )}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summary.map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-sm font-semibold text-slate-700">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
            {"helper" in item && item.helper && <p className="text-xs text-slate-500">{item.helper}</p>}
          </Card>
        ))}
      </div>
      <Card className="p-4">
        <div className="flex gap-4 border-b border-slate-200 mb-4">
          <button
            onClick={() => { setCurrentPage(1); setActiveTab("amc"); }}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${activeTab === "amc" ? "border-[#00133c] text-[#00133c]" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            AMC Contracts
          </button>
          <button
            onClick={() => { setCurrentPage(1); setActiveTab("schedule"); }}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${activeTab === "schedule" ? "border-[#00133c] text-[#00133c]" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            Scheduled Services
          </button>
        </div>

        {activeTab === "amc" ? (
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h3 className="text-lg font-semibold text-slate-900">AMC Contracts ({filteredAmc.length})</h3>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <input
                  type="text"
                  placeholder="Search by Asset Name, ID or Vendor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full md:w-80 rounded-lg border border-slate-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowFilters((v) => !v)}
                    className="self-start rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Filters
                  </button>
                  {role !== "auditor" && (
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setAddAmcError(null);
                        setShowAddAmc(true);
                      }}
                      className="self-start rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
                    >
                      + Add New AMC
                    </button>
                  )}
                </div>
              </div>
            </div>
            {showFilters && (
              <div className="mt-2 grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-2 lg:grid-cols-5 items-end">

                {/* Status Select - Added a label to match DateInput height */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white h-[38px]"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="expiring">Expiring Soon</option>
                    <option value="expired">Expired</option>
                    <option value="newRenew">New Renew</option>
                  </select>
                </div>

                {/* Start Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Start Date
                  </label>
                  <div className="h-[38px]">
                    <DateInput value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                  </div>
                </div>

                {/* End Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    End Date
                  </label>
                  <div className="h-[38px]">
                    <DateInput value={toDate} onChange={(e) => setToDate(e.target.value)} />
                  </div>
                </div>

                {/* Reset Button - Uses items-end from parent grid to align with inputs */}
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setStatusFilter("");
                      setFromDate("");
                      setToDate("");
                      setCurrentPage(1);
                    }}
                    className="w-full lg:w-32 h-[38px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Reset
                  </button>
                </div>

              </div>
            )}
          </>
        ) : (
          /* SCHEDULE LIST */
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Scheduled Services ({filteredSchedule.length})</h3>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <input
                  type="text"
                  placeholder="Search by Asset, ID, Priority, Notes..."
                  value={scheduleSearchQuery}
                  onChange={(e) => {
                    setScheduleSearchQuery(e.target.value);
                    setCurrentSchedulePage(1);
                  }}
                  className="w-full md:w-80 rounded-lg border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowScheduleFilters((v) => !v)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Filters
                  </button>
                  {role !== "auditor" && (() => {
                    const hasActiveAmc = amcList.some((a) => !a.status?.includes("expired"));
                    return (
                      <button
                        onClick={() => window.location.href = "/admin/maintenance/schedule-service"}
                        disabled={!hasActiveAmc}
                        title={!hasActiveAmc ? "No active AMC contracts. Add or renew an AMC first." : "Schedule a maintenance service"}
                        className={`rounded-lg px-3 py-2 text-sm font-semibold shadow-sm transition ${hasActiveAmc
                          ? "bg-[#00133c] text-white hover:bg-[#102a63]"
                          : "bg-slate-200 text-slate-400 cursor-not-allowed"
                        }`}
                      >
                        + Schedule Service
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>

            {showScheduleFilters && (
              <div className="mb-4 grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-2 lg:grid-cols-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white h-[38px]"
                    value={scheduleStatusFilter}
                    onChange={(e) => {
                      setScheduleStatusFilter(e.target.value);
                      setCurrentSchedulePage(1);
                    }}
                  >
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="delayed">Delayed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Service Date From
                  </label>
                  <div className="h-[38px]">
                    <DateInput
                      value={scheduleFromDate}
                      onChange={(e) => {
                        setScheduleFromDate(e.target.value);
                        setCurrentSchedulePage(1);
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Service Date Until
                  </label>
                  <div className="h-[38px]">
                    <DateInput
                      value={scheduleToDate}
                      onChange={(e) => {
                        setScheduleToDate(e.target.value);
                        setCurrentSchedulePage(1);
                      }}
                    />
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => {
                      setScheduleSearchQuery("");
                      setScheduleStatusFilter("");
                      setScheduleFromDate("");
                      setScheduleToDate("");
                      setCurrentSchedulePage(1);
                    }}
                    className="w-full h-[38px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200">
                    <th className="px-2 py-2">S.No</th>
                    <th className="px-2 py-2">Asset ID</th>
                    <th className="px-2 py-2">Asset Name</th>
                    <th className="px-2 py-2">Service Date</th>
                    <th className="px-2 py-2">Priority</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Notes</th>
                    <th className="px-2 py-2">Created By</th>
                    <th className="px-2 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedSchedule.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-4 text-slate-500">No scheduled services found</td></tr>
                  ) : (
                    paginatedSchedule.map((s, idx) => (
                      <tr key={s.id} className="text-slate-800 hover:bg-slate-50">
                        <td className="px-2 py-2 font-semibold">{(currentSchedulePage - 1) * SCHEDULES_PER_PAGE + idx + 1}</td>
                        <td className="px-2 py-2 font-mono text-xs">{s.assetId}</td>
                        <td className="px-2 py-2">{s.assetName}</td>
                        <td className="px-2 py-2">{formatDateDMY(s.date)}</td>
                        <td className="px-2 py-2">
                          <Badge
                            label={s.priority}
                            tone={s.priority.toLowerCase() === "high" ? "critical" : s.priority.toLowerCase() === "medium" ? "warning" : "low"}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <Badge
                            label={s.status || "Pending"}
                            tone={
                              (s.status || "Pending").toLowerCase() === "completed"
                                ? "success"
                                : (s.status || "Pending").toLowerCase() === "cancelled"
                                ? "error"
                                : (s.status || "Pending").toLowerCase() === "delayed"
                                ? "warning"
                                : "info"
                            }
                          />
                          {s.status?.toLowerCase() === "cancelled" && s.cancelReason && (
                            <div className="text-[10px] text-rose-600 font-medium max-w-[120px] truncate" title={s.cancelReason}>
                              Reason: {s.cancelReason}
                            </div>
                          )}
                        </td>
                        <td className="px-2 py-2 max-w-xs truncate" title={s.notes}>{s.notes || "-"}</td>
                        <td className="px-2 py-2 text-xs text-slate-500">{s.createdBy?.split('@')[0]}</td>
                        <td className="px-2 py-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setSelectedAssetId(s.assetId);
                                setSelectedScheduleEntry(s);
                              }}
                              className="p-1 rounded-md text-blue-600 hover:bg-blue-50 transition shrink-0"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleEditSchedule(s)}
                              className="p-1 rounded-md text-amber-600 hover:bg-amber-50 transition shrink-0"
                              title="Edit Schedule"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {role === "admin" && (
                              <button
                                onClick={() => handleDeleteSchedule(s.id)}
                                className="p-1 rounded-md text-rose-600 hover:bg-rose-50 transition shrink-0"
                                title="Delete Schedule"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination for Schedule */}
            {schedule.length > SCHEDULES_PER_PAGE && (
              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setCurrentSchedulePage(p => Math.max(1, p - 1))}
                  disabled={currentSchedulePage === 1}
                  className="rounded border px-2 py-1 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm self-center">Page {currentSchedulePage} of {totalSchedulePages}</span>
                <button
                  onClick={() => setCurrentSchedulePage(p => Math.min(totalSchedulePages, p + 1))}
                  disabled={currentSchedulePage === totalSchedulePages}
                  className="rounded border px-2 py-1 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}

        {/* Start of AMC Table (conditionally rendered by ternery above, but we need to verify structure) */}
        {activeTab === "amc" && (
          <div className="mt-0 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-2">S.No</th>
                  <th className="px-2 py-2">Asset</th>
                  <th className="px-2 py-2">Asset ID</th>
                  <th className="px-2 py-2">Vendor Name</th>
                  <th className="px-2 py-2">Start Date</th>
                  <th className="px-2 py-2">End Date</th>
                  <th className="px-2 py-2">Days Left</th>
                  <th className="px-2 py-2">Annual Cost</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedAmc.map((amc) => (

                  <tr key={amc.assetId || amc.asset} className="text-slate-800">
                    <td className="px-2 py-2 font-semibold">{filteredAmc.indexOf(amc) + 1}</td>
                    <td className="px-2 py-2">{amc.asset}</td>
                    <td className="px-2 py-2">{amc.assetId || "-"}</td>
                    <td className="px-2 py-2">
                      <button
                        className="w-full text-left rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-blue-600 hover:bg-slate-100"
                        onClick={() => setVendorDetail(amc)}
                      >
                        {amc.vendor}
                      </button>
                    </td>

                    <td className="px-2 py-2">{formatDateDMY(amc.start)}</td>
                    <td className="px-2 py-2">{formatDateDMY(amc.end)}</td>
                    <td className="px-2 py-2">{amc.daysLeft}</td>
                    <td className="px-2 py-2">{formatINR(amc.cost)}</td>
                    <td className="px-2 py-2">
                      <Badge
                        label={capitalizeFirst(amc.status)}
                        tone={
                          amc.status.includes("expired")
                            ? "critical"
                            : amc.status.includes("expiring")
                              ? "high"
                              : "low"
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setDetailAsset(amc);
                            setRenewEnd("");
                            setRenewCost("");
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {amc.status === "expired" && role !== "auditor" ? "Renew" : "View Details"}
                        </button>
                        {role === "admin" && (
                          <button
                            onClick={() => handleRemoveAmc(amc.assetId)}
                            className="rounded-lg bg-rose-50 border border-rose-100 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredAmc.length > itemsPerPage && activeTab === "amc" && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            <div className="text-sm text-slate-700">
              Showing{" "}
              <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span>–
              <span className="font-semibold">{Math.min(currentPage * itemsPerPage, filteredAmc.length)}</span> items
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="rounded border px-2 py-1 disabled:opacity-50"
              >
                Previous
              </button>

              {(() => {
                const maxVisible = 3;
                let startPage = Math.max(currentPage - 1, 1);
                let endPage = Math.min(startPage + maxVisible - 1, totalPages);

                if (endPage - startPage + 1 < maxVisible) {
                  startPage = Math.max(endPage - maxVisible + 1, 1);
                }

                return Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`rounded border px-3 py-1 ${currentPage === page
                      ? "bg-[#00133c] text-white"
                      : "bg-white hover:bg-slate-100"
                      }`}
                  >
                    {page}
                  </button>
                ));
              })()}

              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="rounded border px-2 py-1 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>

      {vendorDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setVendorDetail(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Vendor Details
              </h3>
              <button
                className="text-sm text-slate-600 hover:text-slate-800"
                onClick={() => setVendorDetail(null)}
              >
                ✕
              </button>
            </div>

            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p>
                <span className="font-semibold">Name:</span> {vendorDetail.vendor}
              </p>
              <p>
                <span className="font-semibold">Contact:</span>{" "}
                {vendorDetail.contact || "N/A"}
              </p>
              <p>
                <span className="font-semibold">Address:</span>{" "}
                {vendorDetail.vendorAddress || "N/A"}
              </p>
              <p>
                <span className="font-semibold">GST Number:</span>{" "}
                {vendorDetail.vendorGST || "N/A"}
              </p>
            </div>
          </div>
        </div>
      )}

      {detailAsset && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4">
          <div
            ref={detailModalRef}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-500">AMC Detail</p>
                <p className="text-lg font-semibold text-slate-900">
                  {detailAsset.asset}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={downloadAmcPdf}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  ⬇ Download PDF
                </button>

                <button
                  onClick={() => setDetailAsset(null)}
                  className="rounded-full border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                  aria-label="Close"
                >
                  <X size={14} />
                </button>

              </div>
            </div>

            {/* Details */}
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p><span className="font-semibold">Vendor:</span> {detailAsset.vendor}</p>
              <p><span className="font-semibold">Contact:</span> {detailAsset.contact || "N/A"}</p>
              <p>
                <span className="font-semibold">Start:</span> {formatDateDMY(detailAsset.start)}
                &nbsp; | &nbsp;
                <span className="font-semibold">End:</span> {formatDateDMY(detailAsset.end)}
              </p>
              <p><span className="font-semibold">Annual Cost:</span> {formatINR(detailAsset.cost)}</p>
              <p><span className="font-semibold">Status:</span> {detailAsset.status}</p>
              <p><span className="font-semibold">Days Left:</span> {detailAsset.daysLeft}</p>

              {(() => {
                const asset = allAssets.find(
                  a =>
                    (detailAsset.assetId && a.id === detailAsset.assetId) ||
                    a.name === detailAsset.asset
                );

                if (!asset) return null;

                const val = asset.unit_cost_inr || asset.value;
                const qty = asset.quantity || 1;
                const total = val * qty;

                return (
                  <>
                    <p>
                      <span className="font-semibold">Asset Value (per unit):</span>{" "}
                      {formatINR(val)}
                    </p>

                    {qty > 1 && (
                      <>
                        <p><span className="font-semibold">Quantity:</span> {qty}</p>
                        <p>
                          <span className="font-semibold">Total Asset Value:</span>{" "}
                          {formatINR(total)}
                        </p>
                      </>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Renew Section */}
            {detailAsset.status?.includes("expired") && role !== "auditor" && (
              <div className="mt-4 space-y-4">
                <h3 className="text-base font-semibold text-slate-800">
                  Renew AMC
                </h3>

                {/* Start Date */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={renewStart}
                    onChange={(e) => setRenewStart(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={renewEnd}
                    onChange={(e) => setRenewEnd(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Annual Cost */}
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Annual Cost (optional)
                  </label>
                  <input
                    type="number"
                    placeholder="Enter amount"
                    value={renewCost}
                    onChange={(e) => setRenewCost(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Button */}
                <button
                  onClick={handleRenew}
                  className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Renew AMC
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Schedule Modal */}
      {scheduleEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg">Edit Schedule</h3>
              <button onClick={() => setScheduleEdit(null)}><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Service Date</label>
                <DateInput value={scheduleEdit.date} onChange={e => setScheduleEdit({ ...scheduleEdit, date: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Priority</label>
                <select
                  className="w-full border rounded p-2 text-sm"
                  value={scheduleEdit.priority}
                  onChange={e => setScheduleEdit({ ...scheduleEdit, priority: e.target.value })}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  className="w-full border rounded p-2 text-sm"
                  value={scheduleEdit.notes}
                  onChange={e => setScheduleEdit({ ...scheduleEdit, notes: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select
                  className="w-full border rounded p-2 text-sm bg-white"
                  value={scheduleEdit.status || "Pending"}
                  onChange={e => setScheduleEdit({ ...scheduleEdit, status: e.target.value })}
                >
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Delayed">Delayed</option>
                </select>
              </div>
              {scheduleEdit.status === "Cancelled" && (
                <div>
                  <label className="block text-sm font-medium mb-1 text-rose-600 font-semibold">Cancellation Reason *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter reason for cancellation"
                    className="w-full border rounded p-2 text-sm border-rose-300"
                    value={scheduleEdit.cancelReason || ""}
                    onChange={e => setScheduleEdit({ ...scheduleEdit, cancelReason: e.target.value })}
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setScheduleEdit(null)} className="px-3 py-2 border rounded text-sm">Cancel</button>
                <button
                  onClick={async () => {
                    if (scheduleEdit.status === "Cancelled" && !scheduleEdit.cancelReason?.trim()) {
                      alert("Cancellation reason is required when status is Cancelled.");
                      return;
                    }
                    try {
                      const res = await fetch(`${base}/maintenance/schedule/${scheduleEdit.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true", "x-user-email": sessionStorage.getItem("userEmail") || "" },
                        body: JSON.stringify(scheduleEdit)
                      });
                      if (!res.ok) throw new Error("Failed");
                      // update local
                      setSchedule(prev => prev.map(s => s.id === scheduleEdit.id ? scheduleEdit : s));
                      setScheduleEdit(null);
                    } catch (e) { alert("Failed to update"); }
                  }}
                  className="px-3 py-2 bg-blue-900 text-white rounded text-sm font-semibold"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {
        showAddAmc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
            onClick={() => {
              setAddAmcError(null);
              setShowAddAmc(false);
              setNewAmc({
                asset: "", assetId: "", vendor: "", contact: "", vendorAddress: "",  // new
                vendorGST: "", cost: "", start: "", end: ""
              });
              setShowSuggestions(false);
              setIsIdLocked(false);
            }}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">Add New AMC</h3>
                <button
                  className="text-sm text-slate-600 hover:text-slate-800"
                  onClick={() => {
                    setIsEditing(false);
                    setAddAmcError(null);
                    setShowAddAmc(false);
                    setNewAmc({
                      asset: "", assetId: "", vendor: "", contact: "", vendorAddress: "",  // new
                      vendorGST: "", cost: "", start: "", end: ""
                    });
                    setShowSuggestions(false);
                    setIsIdLocked(false);
                  }}
                >
                  ✕
                </button>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">

                {/* Asset Name */}
                <div className="md:col-span-2 relative">
                  <label className="text-sm font-semibold text-slate-800">Asset Name</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newAmc.asset}
                    onChange={(e) => handleAssetNameChange(e.target.value)}
                    onFocus={() => {
                      if (newAmc.asset) setShowSuggestions(true);
                    }}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    autoComplete="off"
                    placeholder="Type to search assets..."
                  />
                  {showSuggestions && (
                    <ul className="absolute z-[60] mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-100 bg-white shadow-lg">
                      {filteredAssets.length > 0 ? (
                        filteredAssets.map((a) => (
                          <li
                            key={a.id}
                            className="cursor-pointer px-4 py-2 text-sm hover:bg-slate-50 border-b border-slate-50 last:border-0"
                            onMouseDown={() => handleAssetSelect(a)}
                          >
                            <div className="font-medium text-slate-900">{a.name}</div>
                            <div className="text-xs text-slate-500">{a.id} • {a.location}</div>
                          </li>
                        ))
                      ) : (
                        <li className="px-4 py-2 text-sm text-slate-500 italic">No matches found</li>
                      )}
                    </ul>
                  )}
                </div>

                {/* Asset ID */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">Asset ID</label>
                  <input
                    className={`mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm ${isIdLocked ? "bg-slate-100 text-slate-500" : "bg-white"}`}
                    value={newAmc.assetId}
                    onChange={(e) => handleAssetIdChange(e.target.value)}
                    readOnly={isIdLocked}
                    placeholder="Auto-fills from selection"
                  />
                </div>

                {/* Vendor Name */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">Vendor Name</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newAmc.vendor}
                    onChange={(e) => setNewAmc({ ...newAmc, vendor: e.target.value })}
                  />
                </div>

                {/* Vendor Contact */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">Vendor Contact</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newAmc.contact}
                    onChange={(e) => setNewAmc({ ...newAmc, contact: e.target.value })}
                  />
                </div>

                {/* Vendor Address ✅ new */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">Vendor Address</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newAmc.vendorAddress}
                    onChange={(e) => setNewAmc({ ...newAmc, vendorAddress: e.target.value })}
                    placeholder="Enter vendor address"
                  />
                </div>

                {/* Vendor GST Number ✅ new */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">GST Number</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newAmc.vendorGST}
                    onChange={(e) => setNewAmc({ ...newAmc, vendorGST: e.target.value })}
                    placeholder="Enter GST number"
                  />
                </div>

                {/* Annual Cost */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">Annual Cost</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={newAmc.cost}
                    onChange={(e) => setNewAmc({ ...newAmc, cost: e.target.value })}
                  />
                </div>

                {/* Start Date */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">Start Date</label>
                  <DateInput value={newAmc.start} onChange={(e) => setNewAmc({ ...newAmc, start: e.target.value })} />
                </div>

                {/* End Date */}
                <div>
                  <label className="text-sm font-semibold text-slate-800">End Date</label>
                  <DateInput value={newAmc.end} onChange={(e) => setNewAmc({ ...newAmc, end: e.target.value })} />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                {/* <button
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                  onClick={() => {
                    setIsEditing(false);
                    setAddAmcError(null);
                    setShowAddAmc(false);
                    setNewAmc({
                      asset: "", assetId: "", vendor: "", contact: "", vendorAddress: "",  // new
                      vendorGST: "", cost: "", start: "", end: ""
                    });
                    setShowSuggestions(false);
                    setIsIdLocked(false);
                  }}
                >
                  Cancel
                </button> */}
                <button
                  className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    try {
                      setAddAmcError(null);
                      if (!newAmc.asset.trim() || !newAmc.assetId.trim() || !newAmc.vendor.trim() || !newAmc.contact.trim() || !newAmc.cost.trim() || !newAmc.start || !newAmc.end) {
                        setAddAmcError("All fields are required.");
                        return;
                      }
                      let res;
                      if (isEditing) {
                        res = await fetch(`${base}/maintenance/amc/${newAmc.assetId}`, {
                          method: "PUT",
                          headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true", "x-user-email": sessionStorage.getItem("userEmail") || "" },
                          body: JSON.stringify(newAmc),
                        });
                      } else {
                        res = await fetch(`${base}/maintenance/amc`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
                          body: JSON.stringify(newAmc),
                        });
                      }

                      if (!res.ok) throw new Error(isEditing ? "Failed to update AMC" : "Failed to add AMC");
                      const data = await res.json();

                      if (isEditing) {
                        setAmcList(prev => prev.map(a => a.assetId === newAmc.assetId ? data : a));
                      } else {
                        if (data?.amc) {
                          setAmcList((prev) => [data.amc, ...prev]);
                        }
                      }

                      // Success: close and reset
                      setIsEditing(false);
                      setNewAmc({
                        asset: "", assetId: "", vendor: "", contact: "", vendorAddress: "",  // new
                        vendorGST: "", cost: "", start: "", end: ""
                      });
                      setShowAddAmc(false);
                      setShowSuggestions(false);
                      setIsIdLocked(false);
                    } catch (err) {
                      setAddAmcError("Failed to add AMC");
                    }
                  }}
                >
                  Add AMC
                </button>
              </div>

              {addAmcError && <p className="mt-2 text-xs text-rose-600">{addAmcError}</p>}
            </div>
          </div>
        )
      }
      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} collection="amc" onSuccess={() => { setShowImport(false); window.location.reload(); }} />
      {selectedAssetId && (
        <AssetDetailModal
          assetId={selectedAssetId}
          serviceDetails={selectedScheduleEntry}
          onClose={() => {
            setSelectedAssetId(null);
            setSelectedScheduleEntry(null);
          }}
        />
      )}
    </div >
  );
}