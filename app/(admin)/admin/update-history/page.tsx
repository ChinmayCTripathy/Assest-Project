"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Loader2, Plus, Search, Filter, RefreshCw, Info, Download } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";


interface UpdateLog {
    _id: string;
    assetId: string;
    assetName: string;
    type: string;
    category: string;
    location: string;
    district: string;
    block: string;
    status: string;
    updateType: string;
    updateTitle: string;
    description: string;
    previousState: string;
    newState: string;
    unitsUpdated: number;
    performedBy: string;
    performedDate: string;
    remarks: string;
}

const UPDATE_TYPES = [
    "Maintenance",
    "Repair",
    "Replacement",
    "Upgrade",
    "Cosmetic",
    "Calibration",
    "Software Update",
    "Installation",
    "Inspection",
    "Other"
];

const updateTypeTone = (t: string): "success" | "warning" | "danger" | "medium" | "primary" => {
    switch (t) {
        case "Maintenance": return "primary";
        case "Repair": return "warning";
        case "Replacement": return "danger";
        case "Upgrade": return "success";
        case "Software Update": return "success";
        case "Cosmetic": return "medium";
        case "Calibration": return "primary";
        case "Installation": return "success";
        case "Inspection": return "medium";
        default: return "medium";
    }
};

export default function UpdateHistoryPage() {
    const [base] = useState(process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api");
    const apiUrl = base.replace(/\/+$/, "");

    const [logs, setLogs] = useState<UpdateLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [search, setSearch] = useState("");
    const [showFilters, setShowFilters] = useState(false);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [typeFilter, setTypeFilter] = useState("All");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [locationFilter, setLocationFilter] = useState("All");
    const [performerFilter, setPerformerFilter] = useState("All");
    const [currentPage, setCurrentPage] = useState(1);
    const [role, setRole] = useState("admin");
    const [submitting, setSubmitting] = useState(false);

    const [selectedLogForDetails, setSelectedLogForDetails] = useState<UpdateLog | null>(null);
    const [assetDetailsForModal, setAssetDetailsForModal] = useState<any>(null);
    const [amcDetailsForModal, setAmcDetailsForModal] = useState<any>(null);
    const [fetchingAssetDetails, setFetchingAssetDetails] = useState(false);

    const [form, setForm] = useState({
        assetName: "",
        assetId: "",
        type: "",
        category: "",
        location: "",
        district: "",
        block: "",
        status: "",
        updateType: "Maintenance",
        updateTitle: "",
        description: "",
        previousState: "",
        newState: "",
        unitsUpdated: 1,
        performedBy: "",
        performedDate: new Date().toISOString().split("T")[0],
        remarks: ""
    });

    const exportToExcel = () => {
        if (filteredLogs.length === 0) {
            alert("No data to export");
            return;
        }

        const worksheetData = filteredLogs.map((log) => ({
            "Date": formatDate(log.performedDate),
            "Asset Name": log.assetName,
            "Asset ID": log.assetId,
            "Type": log.updateType,
            "Title": log.updateTitle,
            "Previous State": log.previousState || "—",
            "New State": log.newState || "—",
            "Units": log.unitsUpdated,
            "Performed By": log.performedBy,
            "Location": `${log.location} ${log.district ? `· ${log.district}` : ""}`,
            "Remarks": log.remarks || "—"
        }));

        const worksheet = XLSX.utils.json_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Updates");
        XLSX.writeFile(workbook, `Update_History_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    const downloadLogDetailsPdf = () => {
        if (!selectedLogForDetails) return;

        const doc = new jsPDF("p", "mm", "a4");
        const pageWidth = doc.internal.pageSize.getWidth();
        const maxTextWidth = pageWidth - 28;
        const generatedOn = new Date().toLocaleString();
        let y = 44;

        const addLine = (label: string, value?: string | number | null) => {
            const safeValue = value === null || value === undefined || value === "" ? "—" : String(value);
            const lines = doc.splitTextToSize(`${label}: ${safeValue}`, maxTextWidth);
            doc.text(lines, 14, y);
            y += lines.length * 6;
        };

        const addSectionTitle = (title: string) => {
            if (y > 265) {
                doc.addPage();
                y = 20;
            }
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text(title, 14, y);
            y += 8;
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
        };

        doc.setFillColor(15, 35, 75);
        doc.rect(0, 0, pageWidth, 32, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text("Asset Update Log Details", 14, 14);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Generated On: ${generatedOn}`, 14, 22);
        doc.setTextColor(31, 41, 55);

        addSectionTitle("Update Information");
        addLine("Title", selectedLogForDetails.updateTitle);
        addLine("Update Type", selectedLogForDetails.updateType);
        addLine("Description", selectedLogForDetails.description);
        addLine("Previous State", selectedLogForDetails.previousState);
        addLine("New State", selectedLogForDetails.newState);
        addLine("Units Updated", selectedLogForDetails.unitsUpdated);
        addLine("Performed By", selectedLogForDetails.performedBy);
        addLine("Performed Date", formatDate(selectedLogForDetails.performedDate));
        addLine("Remarks", selectedLogForDetails.remarks);

        y += 4;
        addSectionTitle("Asset Information");
        addLine("Asset Name", selectedLogForDetails.assetName);
        addLine("Asset ID", selectedLogForDetails.assetId);
        addLine("Type", selectedLogForDetails.type);
        addLine("Category", selectedLogForDetails.category);
        addLine("Location", selectedLogForDetails.location);
        addLine("District", selectedLogForDetails.district);
        addLine("Block", selectedLogForDetails.block);
        addLine("Status", selectedLogForDetails.status);

        doc.save(`Update_Log_${selectedLogForDetails.assetId || selectedLogForDetails._id}.pdf`);
    };

    const [assetOptions, setAssetOptions] = useState<any[]>([]);
    const [fetchingAsset, setFetchingAsset] = useState(false);

    const downloadLogDetailsPdfStyled = () => {
        if (!selectedLogForDetails) return;

        const doc = new jsPDF("p", "pt", "a4");
        const pageWidth = doc.internal.pageSize.getWidth();
        const generatedOn = new Date().toLocaleString();
        const details = selectedLogForDetails;
        const dash = "—";

        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(15, 23, 42);
        doc.text("Asset Update Log Details", pageWidth / 2, 40, { align: "center" });

        const infoStartY = 68;
        doc.setFillColor(245, 247, 250);
        doc.setDrawColor(220);
        doc.roundedRect(40, infoStartY, pageWidth - 80, 132, 6, 6, "FD");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.setTextColor(40);
        doc.text("Generated On:", 55, infoStartY + 28);
        doc.text(generatedOn, 145, infoStartY + 28);
        doc.text("Update Type:", 320, infoStartY + 28);
        doc.text(details.updateType || dash, 410, infoStartY + 28);

        doc.text("Title:", 55, infoStartY + 53);
        doc.text(doc.splitTextToSize(details.updateTitle || dash, 420), 145, infoStartY + 53);

        doc.text("Performed By:", 55, infoStartY + 78);
        doc.text(details.performedBy || dash, 145, infoStartY + 78);
        doc.text("Performed Date:", 320, infoStartY + 78);
        doc.text(formatDate(details.performedDate) || dash, 420, infoStartY + 78);

        doc.text("Units Updated:", 55, infoStartY + 103);
        doc.text(String(details.unitsUpdated ?? dash), 145, infoStartY + 103);
        doc.text("Status:", 320, infoStartY + 103);
        doc.text(details.status || dash, 410, infoStartY + 103);

        doc.text("Description:", 55, infoStartY + 128);
        doc.text(doc.splitTextToSize(details.description || dash, pageWidth - 200), 145, infoStartY + 128);

        autoTable(doc, {
            startY: infoStartY + 165,
            head: [["Field", "Value"]],
            body: [
                ["Previous State", details.previousState || dash],
                ["New State", details.newState || dash],
                ["Remarks", details.remarks || dash],
            ],
            styles: {
                fontSize: 10,
                cellPadding: 7,
            },
            headStyles: {
                fillColor: [0, 19, 60],
                textColor: 255,
                fontStyle: "bold",
            },
            alternateRowStyles: {
                fillColor: [248, 250, 252],
            },
            margin: { left: 40, right: 40 },
        });

        const updateTableEndY = (doc as any).lastAutoTable.finalY || infoStartY + 285;

        autoTable(doc, {
            startY: updateTableEndY + 24,
            head: [["Asset Name", "Asset ID", "Type", "Category", "Location", "District", "Block", "Status"]],
            body: [[
                details.assetName || dash,
                details.assetId || dash,
                details.type || dash,
                details.category || dash,
                details.location || dash,
                details.district || dash,
                details.block || dash,
                details.status || dash,
            ]],
            styles: {
                fontSize: 9,
                cellPadding: 7,
            },
            headStyles: {
                fillColor: [0, 19, 60],
                textColor: 255,
                fontStyle: "bold",
            },
            alternateRowStyles: {
                fillColor: [248, 250, 252],
            },
            margin: { left: 40, right: 40 },
        });

        doc.save(`Update_Log_${details.assetId || details._id}.pdf`);
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return "";
        const d = new Date(dateString);
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    };

    // Extract unique filter options from logs
    const categories = Array.from(new Set(logs.map(l => l.category).filter(Boolean))).sort();
    const locations = Array.from(new Set(logs.map(l => l.location).filter(Boolean))).sort();
    const performers = Array.from(new Set(logs.map(l => l.performedBy).filter(Boolean))).sort();

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/asset-updates`, {
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            });
            const data = await res.json();
            setLogs(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchAssetsForDropdown = async () => {
        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/assets/admin-list?pageSize=1000`, {
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            });
            const data = await res.json();
            setAssetOptions(Array.isArray(data) ? data : data.data || []);
        } catch (err) {
            console.error("Failed to load assets", err);
        }
    };

    useEffect(() => {
        fetchLogs();
        fetchAssetsForDropdown();
        setRole(sessionStorage.getItem("userRole") || "admin");
    }, []);

    const handleAssetNameSelect = (name: string) => {
        const selected = assetOptions.find((a: any) => a.name === name);
        if (!selected) {
            resetForm();
            return;
        }

        const validLocations = Array.isArray(selected.locations) && selected.locations.length > 0
            ? selected.locations
            : [{ location: selected.location, district: selected.district, block: selected.block }];

        if (validLocations.length === 1) {
            handleLocationSelect(selected, validLocations[0]);
        } else {
            // Need user to pick from dropdown
            setForm(prev => ({
                ...prev,
                assetName: selected.name,
                assetId: selected.id,
                type: selected.type || "",
                category: selected.category || "",
                status: selected.status || "",
                location: "",
                district: "",
                block: ""
            }));
        }
    };

    const handleLocationSelect = (selectedAsset: any, locData: any) => {
        if (!selectedAsset || !locData) return;
        setForm(prev => ({
            ...prev,
            assetName: selectedAsset.name,
            assetId: selectedAsset.id,
            type: selectedAsset.type || "",
            category: selectedAsset.category || "",
            status: selectedAsset.status || "",
            location: locData.location || "",
            district: locData.district || "",
            block: locData.block || ""
        }));
    };

    const resetForm = () => {
        setForm({
            assetName: "",
            assetId: "",
            type: "",
            category: "",
            location: "",
            district: "",
            block: "",
            status: "",
            updateType: "Maintenance",
            updateTitle: "",
            description: "",
            previousState: "",
            newState: "",
            unitsUpdated: 1,
            performedBy: "",
            performedDate: new Date().toISOString().split("T")[0],
            remarks: ""
        });
    };

    const handleSubmit = async () => {
        if (!form.assetName || !form.updateTitle || !form.performedBy || !form.performedDate) {
            alert("Please fill all required fields: Asset, Update Title, Performed By, Date");
            return;
        }
        setSubmitting(true);
        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/asset-updates`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "ngrok-skip-browser-warning": "true",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                },
                body: JSON.stringify(form)
            });
            if (!res.ok) {
                const errData = await res.json();
                alert(errData.error || "Failed to save");
                return;
            }
            setShowModal(false);
            fetchLogs();
            resetForm();
        } catch (err) {
            alert("Failed to save");
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        setShowModal(false);
        resetForm();
    };

    const filteredLogs = logs.filter(l => {
        const matchesSearch = l.assetName.toLowerCase().includes(search.toLowerCase()) ||
            l.updateTitle.toLowerCase().includes(search.toLowerCase()) ||
            l.assetId.toLowerCase().includes(search.toLowerCase()) ||
            (l.type && l.type.toLowerCase().includes(search.toLowerCase()));

        const matchesType = typeFilter === "All" || l.updateType === typeFilter;
        const matchesCategory = categoryFilter === "All" || l.category === categoryFilter;
        const matchesLocation = locationFilter === "All" || l.location === locationFilter;
        const matchesPerformer = performerFilter === "All" || l.performedBy === performerFilter;

        let matchesDate = true;
        if (startDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0); // Set to start of the day
            const logDate = new Date(l.performedDate);
            if (logDate < start) matchesDate = false;
        }
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999); // Set to end of the day
            const logDate = new Date(l.performedDate);
            if (logDate > end) matchesDate = false;
        }

        return matchesSearch && matchesType && matchesCategory && matchesLocation && matchesPerformer && matchesDate;
    });

    // Reset pagination to page 1 whenever any filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [search, startDate, endDate, typeFilter, categoryFilter, locationFilter, performerFilter]);

    // Pagination Logic
    const ITEMS_PER_PAGE = 10;
    const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE) || 1;
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedLogs = filteredLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const handleViewDetails = async (log: UpdateLog) => {
        setSelectedLogForDetails(log);
        setAssetDetailsForModal(null);
        setAmcDetailsForModal(null);
        setFetchingAssetDetails(true);
        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const headers = {
                "ngrok-skip-browser-warning": "true",
                ...(token ? { "Authorization": `Bearer ${token}` } : {})
            };

            const [assetRes, amcRes] = await Promise.all([
                fetch(`${apiUrl}/assets/${log.assetId}`, { headers }),
                fetch(`${apiUrl}/maintenance/amc/${log.assetId}`, { headers })
            ]);

            if (assetRes.ok) {
                setAssetDetailsForModal(await assetRes.json());
            }
            if (amcRes.ok) {
                setAmcDetailsForModal(await amcRes.json());
            }
        } catch (err) {
            console.error(err);
        } finally {
            setFetchingAssetDetails(false);
        }
    };

    return (
        <div className="space-y-6 pb-20">
            <div className="flex items-center justify-between">
                <PageHeader
                    title="Asset Update History"
                    subtitle="Track all changes, upgrades, repairs, and maintenance performed on assets"
                    backHref="/admin/asset-list"
                />

                {/* BUTTONS GROUP */}
                <div className="flex items-center gap-3">
                    {/* DOWNLOAD BUTTON - Placed before Log Update */}
                    <button
                        onClick={exportToExcel}
                        className="flex items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
                    >
                        <Download className="h-4 w-4 text-white" />
                        Download Excel
                    </button>

                    {role !== "auditor" && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm transition-all"
                        >
                            <Plus className="h-4 w-4" />
                            Log Update
                        </button>
                    )}
                </div>
            </div>

            {/* Search + Filter row */}
            <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        placeholder="Search by asset name, update title, type, performer..."
                        className="pl-9 pr-4 py-2 text-sm w-full border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <button
                    onClick={() => setShowFilters(prev => !prev)}
                    className="flex items-center gap-2 text-slate-600 text-sm font-medium px-3 py-2 hover:bg-slate-50 rounded-lg border border-slate-200 transition-all"
                >
                    <Filter className="h-4 w-4" />
                    Filters
                </button>
                <button
                    onClick={() => { fetchLogs(); }}
                    className="flex items-center gap-2 text-slate-600 text-sm font-medium px-3 py-2 hover:bg-slate-50 rounded-lg border border-slate-200 transition-all"
                >
                    <RefreshCw className="h-4 w-4" />
                </button>
            </div>

            {/* Filter Panel */}
            {showFilters && (
                <div className="flex flex-wrap items-end gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Start Date</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">End Date</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Update Type</label>
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white min-w-[140px]">
                            <option value="All">All Types</option>
                            {UPDATE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white min-w-[140px] max-w-[200px] truncate">
                            <option value="All">All Categories</option>
                            {categories.map(c => <option key={c as string} value={c as string}>{c as string}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
                        <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white min-w-[140px] max-w-[200px] truncate">
                            <option value="All">All Locations</option>
                            {locations.map(l => <option key={l as string} value={l as string}>{l as string}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Performed By</label>
                        <select value={performerFilter} onChange={e => setPerformerFilter(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white min-w-[140px] max-w-[200px] truncate">
                            <option value="All">All Performers</option>
                            {performers.map(p => <option key={p as string} value={p as string}>{p as string}</option>)}
                        </select>
                    </div>
                    <button
                        onClick={() => { setStartDate(""); setEndDate(""); setTypeFilter("All"); setCategoryFilter("All"); setLocationFilter("All"); setPerformerFilter("All"); setCurrentPage(1); }}
                        className="h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-semibold hover:bg-slate-100"
                    >
                        Clear Filters
                    </button>
                </div>
            )}

            {/* Results count */}
            <div className="flex justify-between items-center text-xs text-slate-500 font-medium">
                <span>
                    Showing {filteredLogs.length === 0 ? 0 : startIndex + 1} to {Math.min(startIndex + ITEMS_PER_PAGE, filteredLogs.length)} of {filteredLogs.length} records
                </span>
                {filteredLogs.length !== logs.length && (
                    <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md border border-emerald-100">
                        {filteredLogs.length} records match your filters
                    </span>
                )}
            </div>

            {/* Table */}
            <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                                <th className="px-4 py-3 text-left">Date</th>
                                <th className="px-4 py-3 text-left">Asset</th>
                                <th className="px-4 py-3 text-left">Update Type</th>
                                <th className="px-4 py-3 text-left">Update Title</th>
                                <th className="px-4 py-3 text-left">Previous → New</th>
                                <th className="px-4 py-3 text-left">Units</th>
                                <th className="px-4 py-3 text-left">Performed By</th>
                                <th className="px-4 py-3 text-left">Location</th>
                                <th className="px-4 py-3 text-left">Remarks</th>
                                <th className="px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={10} className="p-8 text-center text-slate-500"><Loader2 className="h-5 w-5 animate-spin inline mr-2" />Loading update logs...</td></tr>
                            ) : paginatedLogs.length === 0 ? (
                                <tr><td colSpan={10} className="p-8 text-center text-slate-500">No update logs found.</td></tr>
                            ) : paginatedLogs.map((log) => (
                                <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDate(log.performedDate)}</td>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-slate-800">{log.assetName}</p>
                                        <p className="text-xs text-slate-400">{log.assetId}</p>
                                        {log.type && <p className="text-xs text-slate-400">{log.type} · {log.category}</p>}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge label={log.updateType} tone={updateTypeTone(log.updateType)} />
                                    </td>
                                    <td className="px-4 py-3 font-medium text-slate-800">{log.updateTitle}</td>
                                    <td className="px-4 py-3 text-slate-600 text-xs">
                                        {log.previousState || log.newState ? (
                                            <span>{log.previousState || "—"} <span className="text-emerald-600 font-bold">→</span> {log.newState || "—"}</span>
                                        ) : "—"}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700 font-semibold">{log.unitsUpdated || 1}</td>
                                    <td className="px-4 py-3 text-slate-600 italic">{log.performedBy}</td>
                                    <td className="px-4 py-3 text-slate-600 text-xs">{log.location}{log.district ? ` · ${log.district}` : ""}{log.block ? ` · ${log.block}` : ""}</td>
                                    <td className="px-4 py-3 text-slate-500 text-xs max-w-[200px] truncate">{log.remarks || "—"}</td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={() => handleViewDetails(log)}
                                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                            title="View Details"
                                        >
                                            <Info className="h-4 w-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-between">
                        <span className="text-sm text-slate-500">
                            Page <span className="font-semibold text-slate-700">{currentPage}</span> of <span className="font-semibold text-slate-700">{totalPages}</span>
                        </span>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-1.5 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1.5 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </Card>

            {/* Modal Form */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
                    <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden">
                        <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
                            <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                                <Plus className="h-5 w-5 text-emerald-600" /> Log Asset Update
                            </h3>
                            <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 text-xl">✕</button>
                        </div>

                        <div className="p-6 grid gap-6 grid-cols-2 max-h-[80vh] overflow-y-auto">
                            {/* Column 1: Asset Selection */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Asset Name *</label>
                                    <select
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                                        value={form.assetName}
                                        onChange={(e) => handleAssetNameSelect(e.target.value)}
                                    >
                                        <option value="">-- Select Asset --</option>
                                        {Array.from(new Set(assetOptions.map((a: any) => a.name))).sort().map((name: any) => (
                                            <option key={name as string} value={name as string}>{name as string}</option>
                                        ))}
                                    </select>
                                </div>

                                {(() => {
                                    const sel = assetOptions.find((a: any) => a.name === form.assetName);
                                    if (!sel) return null;
                                    const locs = Array.isArray(sel.locations) && sel.locations.length > 0 ? sel.locations : [];
                                    if (locs.length <= 1) return null;

                                    return (
                                        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                            <label className="block text-sm font-semibold text-slate-700 mb-1">Select Specific Location / Unit *</label>
                                            <select
                                                className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                                                value={form.location ? `${form.location}|${form.district}|${form.block}` : ""}
                                                onChange={(e) => {
                                                    const [loc, dist, blk] = e.target.value.split('|');
                                                    handleLocationSelect(sel, { location: loc, district: dist, block: blk });
                                                }}
                                            >
                                                <option value="">-- Select Location --</option>
                                                {locs.map((l: any, i: number) => {
                                                    const val = `${l.location || ""}|${l.district || ""}|${l.block || ""}`;
                                                    const label = `${l.location || "Unknown"} ${l.district ? `- ${l.district}` : ''} ${l.block ? `(${l.block})` : ''}`;
                                                    return (
                                                        <option key={i} value={val}>{label}</option>
                                                    );
                                                })}
                                            </select>
                                        </div>
                                    );
                                })()}

                                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Type</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.type} placeholder="—" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Category</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.category} placeholder="—" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Status</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.status} placeholder="—" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Location</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.location} placeholder="—" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">District</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.district} placeholder="—" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Block</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.block} placeholder="—" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Units Updated</label>
                                    <input
                                        type="number" min={1}
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        value={form.unitsUpdated}
                                        onChange={e => setForm({ ...form, unitsUpdated: parseInt(e.target.value) || 1 })}
                                    />
                                </div>
                            </div>

                            {/* Column 2: Update Details */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Update Type *</label>
                                    <select
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        value={form.updateType}
                                        onChange={e => setForm({ ...form, updateType: e.target.value })}
                                    >
                                        {UPDATE_TYPES.map(t => <option key={t}>{t}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Update Title *</label>
                                    <input
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        placeholder="e.g. Replaced mattress, OS upgrade to Win 11, Painted exterior"
                                        value={form.updateTitle}
                                        onChange={e => setForm({ ...form, updateTitle: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1">Previous State</label>
                                        <input
                                            className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                            placeholder="e.g. v10, old paint, worn mattress"
                                            value={form.previousState}
                                            onChange={e => setForm({ ...form, previousState: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1">New State</label>
                                        <input
                                            className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                            placeholder="e.g. v11, fresh coat, new mattress"
                                            value={form.newState}
                                            onChange={e => setForm({ ...form, newState: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Description</label>
                                    <textarea
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm h-16 resize-none"
                                        placeholder="Describe what was done..."
                                        value={form.description}
                                        onChange={e => setForm({ ...form, description: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Date *</label>
                                    <input type="date" className="w-full p-2 border border-slate-300 rounded-lg text-sm" value={form.performedDate} onChange={e => setForm({ ...form, performedDate: e.target.value })} />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Performed By *</label>
                                    <input
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        placeholder="Name of person / team"
                                        value={form.performedBy}
                                        onChange={e => setForm({ ...form, performedBy: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Remarks</label>
                                    <input
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        placeholder="Any additional notes"
                                        value={form.remarks}
                                        onChange={e => setForm({ ...form, remarks: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-end gap-3">
                            <button onClick={handleClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800">Cancel</button>
                            <button
                                onClick={handleSubmit}
                                disabled={submitting}
                                className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                                {submitting ? "Saving..." : "Save Update Log"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Info Details Modal */}
            {selectedLogForDetails && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
                            <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                                <Info className="h-5 w-5 text-emerald-600" /> Log Entry Details
                            </h3>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={downloadLogDetailsPdfStyled}
                                    className="flex items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
                                >
                                    <Download className="h-4 w-4 text-white" />
                                    Download PDF
                                </button>
                                <button
                                    onClick={() => setSelectedLogForDetails(null)}
                                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200"
                                >
                                    <span className="text-xl leading-none">✕</span>
                                </button>
                            </div>
                        </div>

                        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">

                            {/* General Update Info */}
                            <div>
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Update Information</h4>
                                <div className="bg-slate-50 rounded-lg border border-slate-100 p-4 grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <p className="text-xs text-slate-500 mb-1">Title</p>
                                        <p className="font-semibold text-slate-800 text-lg">{selectedLogForDetails.updateTitle}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1">Update Type</p>
                                        <Badge label={selectedLogForDetails.updateType} tone={updateTypeTone(selectedLogForDetails.updateType)} />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1">Performed By</p>
                                        <p className="font-medium text-slate-700">{selectedLogForDetails.performedBy}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1">Date</p>
                                        <p className="font-medium text-slate-700">{formatDate(selectedLogForDetails.performedDate)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 mb-1">Units Updated</p>
                                        <p className="font-medium text-slate-700">{selectedLogForDetails.unitsUpdated}</p>
                                    </div>

                                    {(selectedLogForDetails.previousState || selectedLogForDetails.newState) && (
                                        <div className="col-span-2 flex items-center gap-3 p-3 bg-white rounded-md border border-slate-200">
                                            <div className="flex-1">
                                                <p className="text-[10px] uppercase font-bold text-slate-400">Previous State</p>
                                                <p className="text-sm font-medium text-slate-700">{selectedLogForDetails.previousState || "—"}</p>
                                            </div>
                                            <div className="text-slate-300 font-bold">→</div>
                                            <div className="flex-1">
                                                <p className="text-[10px] uppercase font-bold text-emerald-600">New State</p>
                                                <p className="text-sm font-medium text-emerald-800">{selectedLogForDetails.newState || "—"}</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="col-span-2">
                                        <p className="text-xs text-slate-500 mb-1">Description</p>
                                        <p className="text-sm text-slate-700 bg-white p-3 rounded-md border border-slate-200">
                                            {selectedLogForDetails.description || "No description provided."}
                                        </p>
                                    </div>

                                    {selectedLogForDetails.remarks && (
                                        <div className="col-span-2">
                                            <p className="text-xs text-slate-500 mb-1">Remarks</p>
                                            <p className="text-sm text-slate-600 italic">{selectedLogForDetails.remarks}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Asset Context */}
                            <div>
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Asset Context</h4>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                                    <div>
                                        <p className="text-[10px] uppercase text-slate-500 font-semibold">Asset Name</p>
                                        <p className="text-sm font-medium text-slate-800">{selectedLogForDetails.assetName}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase text-slate-500 font-semibold">Asset ID</p>
                                        <p className="text-sm text-slate-600 font-mono">{selectedLogForDetails.assetId}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase text-slate-500 font-semibold">Type / Category</p>
                                        <p className="text-sm text-slate-700">{selectedLogForDetails.type} / {selectedLogForDetails.category}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase text-slate-500 font-semibold">Location Details</p>
                                        <p className="text-sm text-slate-700">{selectedLogForDetails.location} <span className="text-slate-400">({selectedLogForDetails.district})</span></p>
                                    </div>
                                </div>
                            </div>

                            {/* AMC Info */}
                            <div>
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex justify-between items-center">
                                    <span>AMC Details</span>
                                    {fetchingAssetDetails && <span className="text-xs lowercase animate-pulse text-emerald-600 font-normal">fetching...</span>}
                                </h4>
                                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                                    {!amcDetailsForModal && !fetchingAssetDetails && (
                                        <p className="text-sm text-slate-500 italic">No AMC records found for this asset.</p>
                                    )}
                                    {amcDetailsForModal && (
                                        <div className="grid grid-cols-2 gap-y-4 gap-x-3">
                                            <div>
                                                <p className="text-[10px] uppercase text-slate-500 font-semibold">AMC Status</p>
                                                <p className="text-sm font-medium text-slate-800">
                                                    {(() => {
                                                        const stat = amcDetailsForModal.status?.toLowerCase() || "";
                                                        if (stat === "no amc") return <span className="text-slate-600">No Active AMC</span>;
                                                        if (stat === "active" || stat === "expiring soon") return <span className="text-emerald-600 font-bold">{amcDetailsForModal.status}</span>;
                                                        return <span className="text-rose-600 font-bold">{amcDetailsForModal.status || "Expired"}</span>;
                                                    })()}
                                                </p>
                                            </div>

                                            {amcDetailsForModal.vendor && amcDetailsForModal.vendor !== "No Active AMC" && amcDetailsForModal.vendor !== "Unknown Vendor (System)" && (
                                                <div>
                                                    <p className="text-[10px] uppercase text-slate-500 font-semibold">Vendor</p>
                                                    <p className="text-sm font-medium text-slate-800">{amcDetailsForModal.vendor}</p>
                                                </div>
                                            )}

                                            {amcDetailsForModal.start && amcDetailsForModal.start !== "-" && (
                                                <div>
                                                    <p className="text-[10px] uppercase text-slate-500 font-semibold">Contract Start</p>
                                                    <p className="text-sm text-slate-700">{formatDate(amcDetailsForModal.start)}</p>
                                                </div>
                                            )}

                                            {amcDetailsForModal.end && amcDetailsForModal.end !== "-" && (
                                                <div>
                                                    <p className="text-[10px] uppercase text-slate-500 font-semibold">Contract Expiry</p>
                                                    <p className="text-sm font-medium text-slate-800">{formatDate(amcDetailsForModal.end)}</p>
                                                </div>
                                            )}

                                            {amcDetailsForModal.cost && amcDetailsForModal.cost !== "0" && (
                                                <div className="col-span-2">
                                                    <p className="text-[10px] uppercase text-slate-500 font-semibold">Contract Cost</p>
                                                    <p className="text-sm text-slate-700">₹{amcDetailsForModal.cost}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
