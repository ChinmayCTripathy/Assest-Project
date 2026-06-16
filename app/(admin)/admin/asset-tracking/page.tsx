"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import {
  Activity,
  AlertTriangle,
  MapPin,
  RefreshCw,
  Play,
  Clock,
  Radio,
  Search,
  CheckCircle,
  XCircle,
  X,
  Loader2
} from "lucide-react";

type TrackingEvent = {
  id: string;
  assetId: string;
  assetName: string;
  rfidTag: string;
  facility: string;
  zone: string;
  eventType: "entry" | "exit" | "alert";
  timestamp: string;
  isAuthorized: boolean;
};

type AssetMin = {
  id: string;
  name: string;
};

export default function AssetTrackingPage() {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const [events, setEvents] = useState<TrackingEvent[]>([]);
  const [assets, setAssets] = useState<AssetMin[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter states
  const [filterEventType, setFilterEventType] = useState<string>("all");
  const [filterSecurityStatus, setFilterSecurityStatus] = useState<string>("all");
  const [filterZone, setFilterZone] = useState<string>("all");
  const [filterStartDate, setFilterStartDate] = useState<string>("");
  const [filterEndDate, setFilterEndDate] = useState<string>("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(5);

  // Simulator state
  const [simAssetId, setSimAssetId] = useState("");
  const [simFacility, setSimFacility] = useState("Directorate of Public Health");
  const [simZone, setSimZone] = useState("Radiology Room 2");
  const [simEventType, setSimEventType] = useState<"entry" | "exit">("entry");
  const [simIsAuthorized, setSimIsAuthorized] = useState(true);
  const [simulating, setSimulating] = useState(false);

  // Asset detail modal
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedAssetName, setSelectedAssetName] = useState("");
  const [assetHistory, setAssetHistory] = useState<TrackingEvent[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const getHeaders = () => {
    const role = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
    return {
      "ngrok-skip-browser-warning": "true",
      ...(role ? { "x-user-role": role } : {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      ...(email ? { "x-user-email": email } : {})
    };
  };

  const loadData = async () => {
    setLoading(true);
    try {
      // Load RFID scan events
      const resEvents = await fetch(`${base}/asset-tracking/events`, {
        headers: getHeaders()
      });
      if (resEvents.ok) {
        const data = await resEvents.json();
        setEvents(data);
      }

      // Load assets for simulator dropdown
      const resAssets = await fetch(`${base}/assets/admin-list?pageSize=50`, {
        headers: getHeaders()
      });
      if (resAssets.ok) {
        const data = await resAssets.json();
        if (data.assets) {
          setAssets(data.assets.map((a: any) => ({ id: a.id || a.asset_id, name: a.name || a.asset_name })));
          if (data.assets.length > 0) {
            setSimAssetId(data.assets[0].id || data.assets[0].asset_id);
          }
        }
      } else {
        // Fallback mock assets if api fails
        setAssets([
          { id: "AST-20260429-001", name: "UltraSound Machine CX50" },
          { id: "AST-20260429-002", name: "Ventilator V60" },
          { id: "AST-20260429-003", name: "Defibrillator D12" }
        ]);
        setSimAssetId("AST-20260429-001");
      }
    } catch (err) {
      console.error("Failed to load tracking data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSimulateScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simAssetId) return;
    setSimulating(true);

    try {
      const res = await fetch(`${base}/asset-tracking/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify({
          assetId: simAssetId,
          facility: simFacility,
          zone: simZone,
          eventType: simEventType,
          isAuthorized: simIsAuthorized
        })
      });

      if (res.ok) {
        await loadData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSimulating(false);
    }
  };

  const loadAssetHistory = async (assetId: string, assetName: string) => {
    setSelectedAssetId(assetId);
    setSelectedAssetName(assetName);
    setLoadingHistory(true);
    try {
      const res = await fetch(`${base}/asset-tracking/events?assetId=${assetId}`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setAssetHistory(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Calculated Stats
  const totalMovements = events.length;
  const activeAlerts = events.filter(e => !e.isAuthorized).length;
  const uniqueTracked = Array.from(new Set(events.map(e => e.assetId))).length;

  // Filter logic
  const filteredEvents = events.filter(e => {
    const matchesSearch =
      e.assetName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.assetId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.rfidTag.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.zone.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesEventType =
      filterEventType === "all" || e.eventType === filterEventType;

    const matchesSecurity =
      filterSecurityStatus === "all" ||
      (filterSecurityStatus === "authorized" && e.isAuthorized) ||
      (filterSecurityStatus === "alert" && !e.isAuthorized);

    const matchesZone =
      filterZone === "all" || e.zone === filterZone;

    const eventTime = new Date(e.timestamp).getTime();
    const matchesStartDate =
      !filterStartDate || eventTime >= new Date(filterStartDate).getTime();
    const matchesEndDate =
      !filterEndDate || eventTime <= new Date(filterEndDate).getTime();

    return matchesSearch && matchesEventType && matchesSecurity && matchesZone && matchesStartDate && matchesEndDate;
  });

  const totalPages = Math.ceil(filteredEvents.length / pageSize);
  const paginatedEvents = filteredEvents.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setFilterEventType("all");
    setFilterSecurityStatus("all");
    setFilterZone("all");
    setFilterStartDate("");
    setFilterEndDate("");
    setCurrentPage(1);
  };

  useEffect(() => {
    const total = Math.ceil(filteredEvents.length / pageSize);
    if (currentPage > total && total > 0) {
      setCurrentPage(total);
    }
  }, [filteredEvents.length, pageSize, currentPage]);

  // Simulated Room Mapping
  const rooms = [
    { name: "Radiology Room 2", description: "Diagnostics Wing" },
    { name: "ICU Ward B", description: "Critical Care" },
    { name: "Emergency Ward", description: "Triage & Trauma" },
    { name: "Main Exit Doorways", description: "Security Exit", isExit: true }
  ];

  const getAssetsInRoom = (roomName: string) => {
    // Group events by asset, find their latest event, check if it's an entry
    const latestEvents: Record<string, TrackingEvent> = {};
    events.forEach(e => {
      if (!latestEvents[e.assetId]) {
        latestEvents[e.assetId] = e;
      }
    });

    return Object.values(latestEvents).filter(
      e => e.zone === roomName && e.eventType === "entry"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Physical Asset Tracking (RFID & Geolocking)"
          subtitle="Real-time physical asset movements, scanner geolocking alerts, and unauthorized exit detection."
        />
        <button
          onClick={loadData}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Feed
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 flex items-center justify-between border-l-4 border-indigo-500 shadow-sm">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Active RFID Scans</p>
            <h4 className="text-2xl font-bold text-slate-900 mt-1">{totalMovements}</h4>
          </div>
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <Radio className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between border-l-4 border-rose-500 shadow-sm bg-rose-50/10">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Geolock Alerts (Active)</p>
            <h4 className="text-2xl font-bold text-rose-600 mt-1">{activeAlerts}</h4>
          </div>
          <div className="rounded-xl bg-rose-50 p-3 text-rose-600 animate-pulse">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between border-l-4 border-emerald-500 shadow-sm">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unique Assets Logged</p>
            <h4 className="text-2xl font-bold text-slate-900 mt-1">{uniqueTracked}</h4>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <Activity className="h-6 w-6" />
          </div>
        </Card>
      </div>

      {/* Grid: Map & Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Floor Map & Room Status */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Visual Map Grid */}
          <Card className="p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-indigo-600" />
              Live Facility Floor Plan (Zone Status)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rooms.map((room) => {
                const assetsInRoom = getAssetsInRoom(room.name);
                const hasAlert = assetsInRoom.some(a => !a.isAuthorized);
                return (
                  <div
                    key={room.name}
                    className={`p-4 rounded-xl border relative transition duration-150 ${
                      room.isExit
                        ? "border-slate-300 bg-slate-50/50 hover:bg-slate-100"
                        : hasAlert
                        ? "border-rose-200 bg-rose-50/10 hover:bg-rose-50/20"
                        : "border-slate-100 bg-white hover:shadow-md hover:border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">{room.name}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{room.description}</span>
                      </div>
                      <Badge label={`${assetsInRoom.length} Assets`} tone={room.isExit ? "neutral" : assetsInRoom.length > 0 ? "active" : "neutral"} />
                    </div>

                    {/* Asset details in this zone */}
                    <div className="mt-3 space-y-1.5">
                      {assetsInRoom.length === 0 ? (
                        <span className="text-[11px] text-slate-400 italic block">No assets in this zone</span>
                      ) : (
                        assetsInRoom.map((evt) => (
                          <div
                            key={evt.id}
                            onClick={() => loadAssetHistory(evt.assetId, evt.assetName)}
                            className="flex items-center justify-between text-xs p-1.5 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-100/60 cursor-pointer transition"
                          >
                            <span className="font-semibold text-slate-700 truncate max-w-[150px]">{evt.assetName}</span>
                            <span className="text-[10px] text-slate-400 font-semibold">{evt.assetId}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Scans Feed */}
          <Card className="p-6">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Radio className="h-4 w-4 text-indigo-600 animate-pulse" />
                Live RFID Scan Log Feed
              </h3>
            </div>

            {/* Premium Filter Controls */}
            <div className="mb-6 space-y-4 border-b border-slate-100 pb-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <Search className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                    placeholder="Search by Asset ID, Name, RFID Tag, etc..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  />
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    onClick={handleResetFilters}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {/* Event Type Filter */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Event Type
                  </label>
                  <select
                    value={filterEventType}
                    onChange={(e) => { setFilterEventType(e.target.value); setCurrentPage(1); }}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Events</option>
                    <option value="entry">Entry</option>
                    <option value="exit">Exit</option>
                  </select>
                </div>

                {/* Security Status Filter */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Security Status
                  </label>
                  <select
                    value={filterSecurityStatus}
                    onChange={(e) => { setFilterSecurityStatus(e.target.value); setCurrentPage(1); }}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Statuses</option>
                    <option value="authorized">Authorized</option>
                    <option value="alert">Security Alert</option>
                  </select>
                </div>

                {/* Zone Filter */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Zone / Room
                  </label>
                  <select
                    value={filterZone}
                    onChange={(e) => { setFilterZone(e.target.value); setCurrentPage(1); }}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Zones</option>
                    {rooms.map(r => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                </div>

                {/* Start Date & Time */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={filterStartDate}
                    onChange={(e) => { setFilterStartDate(e.target.value); setCurrentPage(1); }}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
                  />
                </div>

                {/* End Date & Time */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={filterEndDate}
                    onChange={(e) => { setFilterEndDate(e.target.value); setCurrentPage(1); }}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Page Size Filter */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Show / Page
                  </label>
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                    className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
                  >
                    <option value={5}>5 items</option>
                    <option value={10}>10 items</option>
                    <option value={20}>20 items</option>
                    <option value={50}>50 items</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="pb-3 pr-4">Asset ID</th>
                    <th className="pb-3 pr-4">Asset Name</th>
                    <th className="pb-3 pr-4">RFID Tag</th>
                    <th className="pb-3 pr-4">Location & Zone</th>
                    <th className="pb-3 pr-4">Event</th>
                    <th className="pb-3 pr-4">Security Status</th>
                    <th className="pb-3 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
                  {paginatedEvents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 font-medium italic">
                        No scan events match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedEvents.map((evt) => (
                      <tr
                        key={evt.id}
                        className="hover:bg-slate-50/50 transition cursor-pointer"
                        onClick={() => loadAssetHistory(evt.assetId, evt.assetName)}
                      >
                        <td className="py-3 pr-4 font-bold text-slate-900">{evt.assetId}</td>
                        <td className="py-3 pr-4 font-semibold text-slate-700">{evt.assetName}</td>
                        <td className="py-3 pr-4 text-slate-400 font-mono">{evt.rfidTag}</td>
                        <td className="py-3 pr-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800">{evt.zone}</span>
                            <span className="text-[10px] text-slate-400">{evt.facility}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`inline-block px-1.5 py-0.5 rounded font-bold uppercase tracking-wider text-[9px] ${
                            evt.eventType === "entry" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"
                          }`}>
                            {evt.eventType}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          {evt.isAuthorized ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                              <CheckCircle className="h-3.5 w-3.5" /> Authorized
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100 animate-pulse">
                              <AlertTriangle className="h-3.5 w-3.5" /> Security Alert
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right text-slate-400 font-medium">
                          <div className="flex items-center justify-end gap-1.5">
                            <Clock className="h-3 w-3" />
                            {new Date(evt.timestamp).toLocaleString()}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4">
                <span className="text-xs text-slate-500 font-semibold">
                  Showing {(currentPage - 1) * pageSize + 1} to{" "}
                  {Math.min(currentPage * pageSize, filteredEvents.length)} of{" "}
                  {filteredEvents.length} results
                </span>
                
                <div className="flex items-center gap-1">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition"
                  >
                    Previous
                  </button>
                  
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                        currentPage === p
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "border border-slate-200 text-slate-700 bg-white hover:bg-slate-50"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right: RFID Scanner Simulator Controls */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6 border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/50 shadow-md">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Radio className="h-4 w-4 text-indigo-600 animate-pulse" />
              RFID Scanner Simulator
            </h3>
            
            <form onSubmit={handleSimulateScan} className="space-y-4">
              {/* Asset Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Select Physical Asset
                </label>
                <select
                  value={simAssetId}
                  onChange={(e) => setSimAssetId(e.target.value)}
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                >
                  {assets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} ({asset.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Facility Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Facility Name
                </label>
                <input
                  type="text"
                  required
                  value={simFacility}
                  onChange={(e) => setSimFacility(e.target.value)}
                  className="w-full text-xs font-medium bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>

              {/* Zone / Room */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Scanner Zone (Room / Gate)
                </label>
                <select
                  value={simZone}
                  onChange={(e) => setSimZone(e.target.value)}
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-500"
                >
                  {rooms.map((room) => (
                    <option key={room.name} value={room.name}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Event Type Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Event Action
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimEventType("entry")}
                    className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                      simEventType === "entry"
                        ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Entry
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimEventType("exit")}
                    className={`py-1.5 text-xs font-bold rounded-lg border transition ${
                      simEventType === "exit"
                        ? "bg-blue-50 border-blue-500 text-blue-700"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    Exit
                  </button>
                </div>
              </div>

              {/* Authorization Toggle */}
              <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200/60 shadow-sm">
                <div>
                  <span className="text-xs font-semibold text-slate-700 block">Security Authorization</span>
                  <span className="text-[10px] text-slate-400">Is this physical movement authorized?</span>
                </div>
                <input
                  type="checkbox"
                  checked={simIsAuthorized}
                  onChange={(e) => setSimIsAuthorized(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded"
                />
              </div>

              {/* Run Simulation */}
              <button
                type="submit"
                disabled={simulating}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/10 transition"
              >
                <Play className="h-4 w-4" />
                {simulating ? "Simulating Scanner..." : "Trigger Scan Simulation"}
              </button>
            </form>
          </Card>
        </div>
      </div>

      {/* Asset Movement History Modal */}
      {selectedAssetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setSelectedAssetId(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Radio className="h-5 w-5 text-indigo-600" />
              Tracking Timeline: {selectedAssetName}
            </h3>
            <p className="text-xs text-slate-400 font-semibold mb-4">Asset ID: {selectedAssetId}</p>

            <div className="h-80 overflow-y-auto pr-2 space-y-4">
              {loadingHistory ? (
                <div className="h-full flex items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                  <span className="text-xs">Fetching movement logs...</span>
                </div>
              ) : assetHistory.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400 italic text-xs">
                  No tracking history found.
                </div>
              ) : (
                <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-3.5 before:w-0.5 before:bg-slate-100">
                  {assetHistory.map((h, idx) => (
                    <div key={h.id} className="flex gap-3 relative">
                      <div className={`z-10 h-7 w-7 rounded-full flex items-center justify-center text-[10px] border shadow-sm ${
                        h.isAuthorized ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-rose-50 border-rose-200 text-rose-600"
                      }`}>
                        {h.isAuthorized ? <CheckCircle className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      </div>

                      <div className="flex-1 bg-slate-50 border border-slate-100/60 p-2.5 rounded-xl text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-900 uppercase">
                            {h.eventType} Event
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(h.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-600 font-normal">
                          Detected in <strong className="text-slate-800">{h.zone}</strong> at {h.facility}
                        </p>
                        {!h.isAuthorized && (
                          <span className="mt-1.5 inline-block text-[9px] font-bold text-rose-600 uppercase tracking-wider animate-pulse">
                            Geolock Violation Alert Triggered
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
