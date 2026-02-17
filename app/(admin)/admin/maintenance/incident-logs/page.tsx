"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Loader2, Plus, Search, Filter, AlertTriangle, FileText, CheckCircle, Database } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/app/components/Badge";

interface Log {
    id: string;
    assetId: string;
    assetName: string;
    type: string;
    category: string;
    date: string;
    incidentType: string;
    description: string;
    status: string;
    location: string;
    amcEnd: string;
    reportedBy: string;
}

export default function IncidentLogsPage() {
    const router = useRouter();
    const [base, setBase] = useState(process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api");
    const apiUrl = base.replace(/\/+$/, "");

    const [logs, setLogs] = useState<Log[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [search, setSearch] = useState("");
    const [showFilters, setShowFilters] = useState(false);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const formatDate = (dateString: string) => {
        if (!dateString) return "";

        const d = new Date(dateString);

        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();

        return `${day}/${month}/${year}`;
    };



    // Form State
    const [form, setForm] = useState({
        assetName: "",
        assetId: "",
        type: "",
        category: "",
        date: new Date().toISOString().split('T')[0],
        incidentType: "Observation",
        description: "",
        status: "",
        location: "",
        amcEnd: "",
        reportedBy: ""
    });
    const [role, setRole] = useState("admin");

    // Asset Options for Dropdown
    const [assetOptions, setAssetOptions] = useState<any[]>([]);
    const [fetchingAsset, setFetchingAsset] = useState(false);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/maintenance/logs`, {
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            });
            const data = await res.json();
            setLogs(data);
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
            // Backend returns raw array for /admin-list, but pagination wrapper returns { data: [] }
            setAssetOptions(Array.isArray(data) ? data : data.data || []);
        } catch (err) {
            console.error("Failed to load assets", err);
        }
    };

    useEffect(() => {
        if (base) {
            fetchLogs();
            fetchAssetsForDropdown();
            setRole(sessionStorage.getItem("userRole") || "admin");
        }
    }, [base]);

    // Autofill Logic
    const handleAssetSelect = async (name: string) => {
        const selected = assetOptions.find(a => a.name === name);
        // Even if we find it in options, let's fetch details to be sure if we want fresh data or if options are partial
        // Or we can just use the selected object if it has enough info.
        // The plan mentioned a specific autofill endpoint. Let's use it to be robust or fallback to local find.

        setForm(prev => ({ ...prev, assetName: name, assetId: selected?.id || "", type: selected?.type || "", category: selected?.category || "", status: selected?.status || "", location: selected?.location || "" }));

        // Optional: Fetch extra details if not in list (like AMC end)
        try {
            setFetchingAsset(true);
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const res = await fetch(`${apiUrl}/maintenance/asset-details?name=${encodeURIComponent(name)}`, {
                headers: {
                    "ngrok-skip-browser-warning": "true",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            });
            if (res.ok) {
                const details = await res.json();
                setForm(prev => ({
                    ...prev,
                    assetId: details.id,
                    type: details.type,
                    category: details.category,
                    status: details.status,
                    location: details.location,
                    amcEnd: details.amcEnd || "N/A"
                }));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setFetchingAsset(false);
        }
    };

    const resetForm = () => {
        setForm({
            assetName: "",
            assetId: "",
            type: "",
            category: "",
            date: new Date().toISOString().split('T')[0],
            incidentType: "Observation",
            description: "",
            status: "",
            location: "",
            amcEnd: "",
            reportedBy: ""
        });
    };

    const mainSubmit = async () => {
        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            await fetch(`${apiUrl}/maintenance/logs`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "ngrok-skip-browser-warning": "true",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                },
                body: JSON.stringify(form)
            });
            setShowModal(false);
            fetchLogs();
            resetForm();
        } catch (err) {
            alert("Failed to save");
        }
    };

    const handleClose = () => {
        setShowModal(false);
        resetForm();
    };

    // AMC Expiry Check
    const isAmcExpired = () => {
        if (!form.amcEnd || form.amcEnd === "N/A" || form.amcEnd === "-") return false;
        const expiry = new Date(form.amcEnd);
        const today = new Date();
        // Reset time parts for accurate date comparison
        today.setHours(0, 0, 0, 0);
        return expiry < today;
    };

    const amcExpired = isAmcExpired();

    // Filter Logic
    const filteredLogs = logs.filter(l =>
        l.assetName.toLowerCase().includes(search.toLowerCase()) ||
        l.description.toLowerCase().includes(search.toLowerCase()) ||
        l.incidentType.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6 pb-20">
            <div className="flex items-center justify-between">
                <PageHeader title="Incident Logs" subtitle="Unstructured technician notes & observations" backHref="/admin/maintenance/schedule" />
                <div className="flex gap-3">
                    <button
                        onClick={() => router.push("/admin/analytics/breakdown-prediction")}
                        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-md"
                    >
                        <div className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-200 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
                        </div>
                        Breakdown Prediction <sup className="text-[10px] ml-1">AI</sup>
                    </button>
                    {role !== "auditor" && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm"
                        >
                            <Plus className="h-4 w-4" />
                            Add Incident Log
                        </button>
                    )}
                </div>
            </div>

            {/* Search row */}
            <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        placeholder="Search logs by asset, description, type..."
                        className="pl-9 pr-4 py-2 text-sm w-full border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                {/* UPDATED FILTER BUTTON */}
                <button
                    onClick={() => setShowFilters(prev => !prev)}
                    className="flex items-center gap-2 text-slate-600 text-sm font-medium px-3 py-2 hover:bg-slate-50 rounded-lg border border-slate-200 transition-all"
                >
                    <Filter className="h-4 w-4" />
                    Filters
                </button>
            </div>

            {/* FILTER PANEL */}
            {showFilters && (
                <div className="mt-3 flex flex-wrap items-end gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">

                    {/* Start Date */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Start Date
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                            className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                        />
                    </div>

                    {/* End Date */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                            End Date
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                            className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                        />
                    </div>

                    {/* Clear */}
                    <button
                        onClick={() => {
                            setStartDate("");
                            setEndDate("");
                        }}
                        className="h-[38px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-semibold hover:bg-slate-100"
                    >
                        Refresh
                    </button>

                </div>
            )}


            <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                                <th className="px-4 py-3 text-left">Date</th>
                                <th className="px-4 py-3 text-left">Asset</th>
                                <th className="px-4 py-3 text-left">Incident Type</th>
                                <th className="px-4 py-3 text-left w-1/3">Description</th>
                                <th className="px-4 py-3 text-left">Status</th>
                                <th className="px-4 py-3 text-left">Location</th>
                                <th className="px-4 py-3 text-left">Reported By</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={7} className="p-8 text-center text-slate-500">Loading logs...</td></tr>
                            ) : filteredLogs.length === 0 ? (
                                <tr><td colSpan={7} className="p-8 text-center text-slate-500">No logs found.</td></tr>
                            ) : filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                                        {formatDate(log.date)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-slate-800">{log.assetName}</p>
                                        <p className="text-xs text-slate-400">{log.assetId}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold ${log.incidentType === 'Error' ? 'bg-rose-50 text-rose-700' :
                                            log.incidentType === 'Warning' ? 'bg-amber-50 text-amber-700' :
                                                'bg-blue-50 text-blue-700'
                                            }`}>
                                            {log.incidentType === 'Error' ? <AlertTriangle className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                                            {log.incidentType}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-slate-700 leading-snug">{log.description}</td>
                                    <td className="px-4 py-3">
                                        <Badge label={log.status} tone={log.status === 'Active' ? 'success' : 'medium'} />
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">{log.location}</td>
                                    <td className="px-4 py-3 text-slate-600 italic">{log.reportedBy}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Floating Modal Form */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden scale-in-center">
                        <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
                            <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                                <Plus className="h-5 w-5 text-emerald-600" /> New Incident Log
                            </h3>
                            <button onClick={handleClose} className="text-slate-400 hover:text-slate-600">✕</button>
                        </div>

                        <div className="p-6 grid gap-6 grid-cols-2 max-h-[80vh] overflow-y-auto">
                            {/* Column 1: Asset Selection & Autofill */}
                            <div className="space-y-4">
                                <label className="block text-sm font-semibold text-slate-700">Asset Name</label>
                                <select
                                    className="w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                                    value={form.assetName}
                                    onChange={(e) => handleAssetSelect(e.target.value)}
                                >
                                    <option value="">-- Select Asset --</option>
                                    {assetOptions.map(a => <option key={a.id} value={a.name}>{a.name}</option>)}
                                </select>

                                {fetchingAsset && <p className="text-xs text-emerald-600 animate-pulse">Fetching details...</p>}

                                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Type</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.type} placeholder="-" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Category</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.category} placeholder="-" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Status</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.status} placeholder="-" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-400 uppercase">Location</label>
                                        <input className="w-full bg-transparent text-sm font-semibold text-slate-700" disabled value={form.location} placeholder="-" />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="text-xs font-bold text-slate-400 uppercase">AMC End Date</label>
                                        <div className="flex items-center gap-2">
                                            <input className={`w-full bg-transparent text-sm font-semibold ${amcExpired ? "text-rose-600" : "text-slate-700"}`} disabled value={formatDate(form.amcEnd)}
                                                placeholder="-" />
                                            {amcExpired && <span className="text-[10px] font-bold text-white bg-rose-500 px-1.5 py-0.5 rounded">EXPIRED</span>}
                                        </div>
                                    </div>
                                </div>
                                {amcExpired && (
                                    <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-100 rounded-lg">
                                        <AlertTriangle className="h-4 w-4 text-rose-600 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-semibold text-rose-700">AMC Expired!</p>
                                            <p className="text-xs text-rose-600">You cannot modify or log incidents for assets with expired maintenance contracts. Please renew the AMC first.</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Column 2: Log Details */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        value={form.date}
                                        onChange={e => setForm({ ...form, date: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Incident Type</label>
                                    <select
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                                        value={form.incidentType}
                                        onChange={e => setForm({ ...form, incidentType: e.target.value })}
                                        disabled={amcExpired}
                                    >
                                        <option>Observation</option>
                                        <option>Minor Issue</option>
                                        <option>Functional Error</option>
                                        <option>Equipment Breakdown</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Description / Technician Note</label>
                                    <textarea
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm h-24 resize-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-50 disabled:text-slate-400"
                                        placeholder="Describe the issue, error codes, or observations..."
                                        value={form.description}
                                        onChange={e => setForm({ ...form, description: e.target.value })}
                                        disabled={amcExpired}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-1">Reported By</label>
                                    <input
                                        className="w-full p-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-50 disabled:text-slate-400"
                                        placeholder="Enter Name"
                                        value={form.reportedBy}
                                        onChange={e => setForm({ ...form, reportedBy: e.target.value })}
                                        disabled={amcExpired}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-slate-50 border-t border-slate-200 p-4 flex justify-end gap-3">
                            <button onClick={handleClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800">Cancel</button>
                            <button
                                onClick={mainSubmit}
                                disabled={amcExpired}
                                className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm disabled:bg-slate-300 disabled:cursor-not-allowed"
                            >
                                {amcExpired ? "AMC Expired" : "Save Incident Log"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
