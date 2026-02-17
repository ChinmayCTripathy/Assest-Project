"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Download } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";
import jsPDF from "jspdf";

export default function DisposalReportPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [disposals, setDisposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [expiryFrom, setExpiryFrom] = useState("");
  const [expiryTo, setExpiryTo] = useState("");

  const [disposalFrom, setDisposalFrom] = useState("");
  const [disposalTo, setDisposalTo] = useState("");

  const [showPOModal, setShowPOModal] = useState(false);
  const [poRecord, setPoRecord] = useState<any | null>(null);

  const [poDate, setPoDate] = useState(new Date().toISOString().split("T")[0]);


  const filteredDisposals = disposals.filter((d) => {
    const searchText = search.toLowerCase();

    /* ---------- TEXT SEARCH ---------- */
    const matchesSearch =
      d.name?.toLowerCase().includes(searchText) ||
      d.batch?.toLowerCase().includes(searchText) ||
      d.method?.toLowerCase().includes(searchText) ||
      d.disposedBy?.toLowerCase().includes(searchText) ||
      d.severity?.toLowerCase().includes(searchText);

    /* ---------- EXPIRY DATE FILTER ---------- */
    const expiryDate = d.expiry ? new Date(d.expiry) : null;

    const matchesExpiryFrom =
      !expiryFrom || (expiryDate && expiryDate >= new Date(expiryFrom));

    const matchesExpiryTo =
      !expiryTo || (expiryDate && expiryDate <= new Date(expiryTo));

    /* ---------- DISPOSAL DATE FILTER ---------- */
    const disposalDate = d.disposalDate ? new Date(d.disposalDate) : null;

    const matchesDisposalFrom =
      !disposalFrom || (disposalDate && disposalDate >= new Date(disposalFrom));

    const matchesDisposalTo =
      !disposalTo || (disposalDate && disposalDate <= new Date(disposalTo));

    return (
      matchesSearch &&
      matchesExpiryFrom &&
      matchesExpiryTo &&
      matchesDisposalFrom &&
      matchesDisposalTo
    );
  });

  const downloadDisposalPdf = (record: any) => {
    const doc = new jsPDF("p", "pt", "a4");
    const margin = 40;
    let y = margin;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Disposal Details", margin, y);
    y += 30;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);

    const addLine = (label: string, value: string | number) => {
      doc.text(`${label}: ${value}`, margin, y);
      y += 20;
    };

    addLine("Item Name", record.name || "-");
    addLine("Batch", record.batch || "-");
    addLine("Quantity Disposed", record.quantityDisposed || "-");
    addLine("Original Quantity", record.originalQuantity || "-");
    addLine("Reason", record.reason || "-");
    addLine("Method", record.method || "-");
    addLine("Disposal Date", record.disposalDate || "-");
    addLine("Expiry Date", record.expiry || "-");
    addLine("Disposed By", record.disposedBy || "-");
    addLine("Severity", record.severity || "-");
    addLine("Remarks", record.remarks || "-");

    // Trigger download
    doc.save(`disposal-${record.name || "record"}.pdf`);
  };



  useEffect(() => {
    const fetchDisposals = async () => {
      try {
        const cleanBase = base.replace(/\/+$/g, "");
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${cleanBase}/inventory/disposal-report`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText || "Failed to fetch disposal report");
        }

        const data = await res.json();

        const records = Array.isArray(data)
          ? data
          : data.reports || data.data || data.items || [];

        // Sort newest first
        records.sort((a: any, b: any) =>
          new Date(b.disposalDate).getTime() - new Date(a.disposalDate).getTime()
        );

        setDisposals(records);
      } catch (err: any) {
        console.error(err);
        alert("Could not load disposal report: " + err.message);
      } finally {
        setLoading(false);
      }
    };

    if (base) fetchDisposals();
  }, [base]);

  // Helper for consistent date formatting (DD-MM-YYYY)
  const formatDate = (value: string) => {
    if (!value || value === "N/A") return "N/A";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value; // Return original if invalid
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const handleExportCSV = () => {
    const headers = [
      "Item Name",
      "Batch",
      "Quantity Disposed",
      "Original Quantity",
      "Reason",
      "Method",
      "Disposal Date",
      "Disposed By",
      "Expiry Date",
      "Severity",
      "Remarks",
    ];

    const rows = disposals.map((d) => [
      d.name || "",
      d.batch || "",
      d.quantityDisposed || 0,
      d.originalQuantity || "",
      d.reason || "",
      d.method || "",
      ` ${formatDate(d.disposalDate)}`, // Propend space to force text
      d.disposedBy || "",
      ` ${formatDate(d.expiry)}`, // Prepend space to force text
      d.severity || "",
      d.remarks || "",
    ]);

    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      csvContent += row
        .map((field) => `"${String(field).replace(/"/g, '""')}"`)
        .join(",") + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `disposal-report-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Disposal Report"
        subtitle="Complete record of all disposed inventory items"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="p-4">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-slate-900">
            Disposal Records ({disposals.length})
          </h3>

          <button
            onClick={handleExportCSV}
            disabled={disposals.length === 0}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search */}
          <input
            type="text"
            placeholder="Search by Item, Batch, Method, Disposed By, Severity"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:max-w-md rounded-lg border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters((p) => !p)}
            className="w-fit rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {showFilters ? "Hide Filters" : "Show Filters"}
          </button>
        </div>

        {showFilters && (
          <div className="mb-6 space-y-4 rounded-lg border border-slate-100 bg-slate-50 p-4">

            {/* -------- Expiry Date Row -------- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <DateInput
                label="Expiry From"
                value={expiryFrom}
                onChange={(e) => setExpiryFrom(e.target.value)}
              />

              <DateInput
                label="Expiry To"
                value={expiryTo}
                onChange={(e) => setExpiryTo(e.target.value)}
              />

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setExpiryFrom("");
                    setExpiryTo("");
                  }}
                  disabled={!expiryFrom && !expiryTo}
                  className="h-10 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Clear Expiry
                </button>
              </div>
            </div>

            {/* -------- Disposal Date Row -------- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <DateInput
                label="Disposal From"
                value={disposalFrom}
                onChange={(e) => setDisposalFrom(e.target.value)}
              />

              <DateInput
                label="Disposal To"
                value={disposalTo}
                onChange={(e) => setDisposalTo(e.target.value)}
              />

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    setDisposalFrom("");
                    setDisposalTo("");
                  }}
                  disabled={!disposalFrom && !disposalTo}
                  className="h-10 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Clear Disposal
                </button>
              </div>
            </div>

          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-slate-500">
            Loading disposal records...
          </div>
        ) : disposals.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No disposal records found yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-600 font-medium">
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3 text-center">Qty Disposed</th>
                  <th className="px-4 py-3 text-center">Original Qty</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Disposal Date</th>
                  <th className="px-4 py-3">Disposed By</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Remarks</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {disposals.map((record, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {record.name}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{record.batch}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-900">
                      {record.quantityDisposed}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-700">
                      {record.originalQuantity}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{record.reason}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {formatDate(record.disposalDate)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {record.disposedBy}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{formatDate(record.expiry)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${record.severity?.toLowerCase() === "critical"
                          ? "bg-rose-100 text-rose-700"
                          : record.severity?.toLowerCase() === "high"
                            ? "bg-amber-100 text-amber-700"
                            : record.severity?.toLowerCase() === "medium"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                      >
                        {record.severity || "Low"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 italic">
                      {record.remarks || "-"}
                    </td>
                    <td className="px-4 py-3 text-center flex items-center justify-center gap-2">
                      {/* View button */}
                      <button
                        onClick={() => setSelectedRecord(record)}
                        className="rounded-full hover:bg-slate-200 p-1 text-slate-600 transition"
                        title="View Details"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none"
                          viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>

                      {/* Purchase Order button */}
                      <button
                        onClick={() => {
                          setPoRecord(record);
                          setShowPOModal(true);
                        }}
                        title="Purchase Order"
                        className="rounded-full hover:bg-green-100 p-1 text-green-600 transition"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none"
                          viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.5 6M17 13l1.5 6M6 21h12" />
                        </svg>
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedRecord(null)}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="text-xl font-bold text-slate-900 mb-6">Disposal Details</h3>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Item Name</label>
                  <p className="text-sm font-semibold text-slate-900">{selectedRecord.name}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Batch</label>
                  <p className="text-sm font-medium text-slate-900">{selectedRecord.batch}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Qty Disposed</label>
                  <p className="text-sm font-medium text-slate-900">{selectedRecord.quantityDisposed}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Original Qty</label>
                  <p className="text-sm font-medium text-slate-900">{selectedRecord.originalQuantity}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Reason</label>
                  <p className="text-sm font-medium text-slate-900">{selectedRecord.reason}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Method</label>
                  <p className="text-sm font-medium text-slate-900">{selectedRecord.method}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Date of Disposal</label>
                  <p className="text-sm font-medium text-slate-900">{formatDate(selectedRecord.disposalDate)}</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Expiry Date</label>
                  <p className="text-sm font-medium text-slate-900">{formatDate(selectedRecord.expiry)}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Disposed By</label>
                <p className="text-sm font-medium text-slate-900 break-all">{selectedRecord.disposedBy}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Severity</label>
                <span
                  className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${selectedRecord.severity?.toLowerCase() === "critical"
                    ? "bg-rose-100 text-rose-700"
                    : selectedRecord.severity?.toLowerCase() === "high"
                      ? "bg-amber-100 text-amber-700"
                      : selectedRecord.severity?.toLowerCase() === "medium"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                >
                  {selectedRecord.severity || "Low"}
                </span>
              </div>


              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase">Remarks</label>
                <p className="text-sm font-medium text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 mt-1">
                  {selectedRecord.remarks || "No remarks provided."}
                </p>
              </div>

              <div className="mt-4 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="px-4 py-2 text-sm rounded-md border"
                >
                  Close
                </button>

                <button
                  onClick={() => downloadDisposalPdf(selectedRecord)}
                  className="px-4 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700"
                >
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showPOModal && poRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setShowPOModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setShowPOModal(false)}
              className="absolute top-3 right-3 text-slate-500 hover:text-slate-700"
            >
              ✕
            </button>

            <h3 className="text-lg font-bold text-slate-900 mb-6">Create Purchase Order</h3>

            <div className="grid grid-cols-2 gap-4">
              {/* Supplier */}
              <div className="col-span-2 md:col-span-1">
                <label className="text-xs font-semibold text-slate-500">To (Supplier) *</label>
                <input
                  type="text"
                  placeholder="Supplier name/address"
                  className="w-full rounded-md border px-3 py-2 text-sm"
                />
              </div>

              {/* From */}
              <div className="col-span-2 md:col-span-1">
                <label className="text-xs font-semibold text-slate-500">From (Your Company)</label>
                <input
                  type="text"
                  value="Warehouse Admin"
                  disabled
                  className="w-full rounded-md border px-3 py-2 text-sm bg-slate-100"
                />
              </div>

              {/* Item Name */}
              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-500">Item Name</label>
                <input
                  type="text"
                  value={poRecord.name}
                  disabled
                  className="w-full rounded-md border px-3 py-2 text-sm bg-slate-100"
                />
              </div>

              {/* Current Stock */}
              <div>
                <label className="text-xs font-semibold text-slate-500">Current Stock</label>
                <input
                  type="number"
                  value={poRecord.currentStock || 0}
                  disabled
                  className="w-full rounded-md border px-3 py-2 text-sm bg-slate-100"
                />
              </div>

              {/* Min Required */}
              <div>
                <label className="text-xs font-semibold text-slate-500">Min Required</label>
                <input
                  type="number"
                  value={poRecord.minRequired || 0}
                  disabled
                  className="w-full rounded-md border px-3 py-2 text-sm bg-slate-100"
                />
              </div>

              {/* Reorder Point */}
              <div>
                <label className="text-xs font-semibold text-slate-500">Reorder Point</label>
                <input
                  type="number"
                  value={poRecord.reorderPoint || 0}
                  disabled
                  className="w-full rounded-md border px-3 py-2 text-sm bg-slate-100"
                />
              </div>

              {/* Date */}
              <div>
                <label className="text-xs font-semibold text-slate-500">Date</label>
                <input
                  type="date"
                  value={poDate}
                  onChange={(e) => setPoDate(e.target.value)}
                  className="w-full rounded-md border px-3 py-2 text-sm"
                />
              </div>


              {/* Quantity */}
              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-500">Quantity *</label>
                <input
                  type="number"
                  placeholder="How many to order"
                  className="w-full rounded-md border px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowPOModal(false)}
                className="px-4 py-2 text-sm rounded-md border"
              >
                Cancel
              </button>

              <button
                onClick={() => {
                  setShowPOModal(false);
                  window.location.href = "/admin/purchase-orders/create";
                }}
                className="px-4 py-2 text-sm rounded-md bg-green-600 text-white hover:bg-green-700"
              >
                Create PO
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}