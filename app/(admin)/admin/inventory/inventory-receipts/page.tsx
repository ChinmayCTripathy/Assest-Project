"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { DateInput } from "@/app/components/DateInput";
import { Info } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { Download } from "lucide-react";


type ReceiptBatch = {
  batchNumber?: string;
  quantity?: number;
  expiryDate?: string;
};

type ReceiptItem = {
  name: string;
  category: string;
  unit?: string;
  location?: string;
  quantity: number;
  value: number;
  batches?: ReceiptBatch[];
};

type ReceiptUser = {
  email?: string;
  role?: string;
  level?: string;
};

type Receipt = {
  id: string;
  type: "stock-in" | "stock-out";
  createdAt: string;
  user?: ReceiptUser;
  status?: string;
  items: ReceiptItem[];
  meta?: Record<string, any>;
};

// Clean numbers: remove everything except digits and decimal
const cleanNumber = (val: number | string | undefined) => {
  if (val == null) return 0;
  const cleaned = String(val).replace(/[^\d.]/g, ""); // removes ¹, spaces, commas, etc.
  return Number(cleaned) || 0;
};

const cleanText = (val: any): string => {
  return String(val ?? "")
    .normalize("NFKD")        // normalize unicode
    .replace(/[¹]/g, "")      // remove superscript 1
    .replace(/[^\x00-\x7F]/g, "") // remove other strange unicode (optional but recommended)
    .replace(/\s+/g, " ")     // fix spacing
    .trim();
};


// Format values safely for PDF and UI
const formatValue = (val: number | string) => {
  const num = cleanNumber(val); // ensure any weird symbols are removed
  if (num === 0) return "₹0";

  // Format number in Indian currency style
  return `₹${num.toLocaleString("en-IN")}`;
};


const handleDownloadPDF = (receipt: Receipt) => {
  const doc = new jsPDF();

  // ✅ helper to remove unwanted symbols
  const cleanText = (val: any): string => {
    return String(val ?? "")
      .normalize("NFKD")
      .replace(/[¹]/g, "")
      .replace(/[^\x00-\x7F]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  // --- STYLED HEADER ---
  // Blue header bar
  doc.setFillColor(41, 128, 185); // Professional Blue
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 25, "F");

  // Title in White
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("INVENTORY RECEIPT", doc.internal.pageSize.getWidth() / 2, 16, {
    align: "center",
  });

  // Reset Text Color for body
  doc.setTextColor(40, 40, 40);

  // --- TOP SECTION (META DATA) ---
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(cleanText(`Receipt ID: ${receipt.id}`), 10, 35);
  
  // Horizontal Line separator
  doc.setDrawColor(200, 200, 200);
  doc.line(10, 38, 200, 38);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(cleanText(`Type: ${formatReceiptType(receipt.type)}`), 10, 45);
  doc.text(cleanText(`Created At: ${formatTimestamp(receipt.createdAt)}`), 10, 52);

  const userText = `Created By: ${receipt.user?.role || "—"}${
    receipt.user?.level ? ` (${receipt.user.level})` : ""
  }`;
  doc.text(cleanText(userText), 120, 45);

  if (receipt.status) {
    doc.setFont("helvetica", "bold");
    doc.text(cleanText(`Status: ${receipt.status.toUpperCase()}`), 120, 52);
  }

  let y = 65;

  // --- ITEMS SECTION ---
  doc.setFillColor(245, 245, 245); // Light Gray Background for "Items" header
  doc.rect(10, y - 5, 190, 8, "F");
  
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("ITEMS SUMMARY", 12, y);
  y += 10;

  receipt.items.forEach((item, idx) => {
    // Check for page break
    if (y > 270) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(cleanText(`${idx + 1}. ${item.name}`), 10, y);
    
    doc.setFont("helvetica", "italic");
    doc.setFontSize(10);
    doc.text(cleanText(`(${item.category})`), 150, y, { align: "right" });
    y += 6;

    const qty = cleanNumber(item.quantity);
    const value = cleanNumber(item.value);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      cleanText(`Qty: ${qty} | Value: ${formatValue(value)} | Unit: ${item.unit || "—"}`),
      15,
      y
    );
    y += 6;

    // Batches with a slight indent and bullet
    if (item.batches && item.batches.length > 0) {
      item.batches.forEach((batch) => {
        const batchQty = cleanNumber(batch.quantity);
        doc.setTextColor(100, 100, 100); // Muted gray for batches
        doc.text(
          cleanText(
            `• Batch: ${batch.batchNumber || "N/A"} | Qty: ${batchQty} | Expiry: ${batch.expiryDate || "N/A"}`
          ),
          20,
          y
        );
        y += 5;
      });
      doc.setTextColor(40, 40, 40); // Reset
    }

    y += 4;
  });

  // --- TOTALS SECTION ---
  const totals = getReceiptTotals(receipt);
  const totalQty = cleanNumber(totals.totalQty);
  const totalValue = cleanNumber(totals.totalValue);

  // Ensure totals aren't cut off at the bottom
  if (y > 250) {
    doc.addPage();
    y = 20;
  }

  y += 5;
  doc.setDrawColor(41, 128, 185);
  doc.setLineWidth(0.5);
  doc.line(10, y, 200, y); // Blue line before totals
  y += 10;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("TOTALS", 10, y);
  y += 7;

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(cleanText(`Total Quantity: ${totalQty}`), 10, y);
  
  doc.setFont("helvetica", "bold");
  doc.text(cleanText(`Total Value: ${formatValue(totalValue)}`), 120, y);
  y += 7;

  doc.setFont("helvetica", "italic");
  doc.setFontSize(10);
  doc.text(cleanText(`Units Used: ${totals.units.join(", ") || "—"}`), 10, y);

  // Save PDF
  doc.save(`Receipt_${receipt.id}.pdf`);
};




const formatReceiptType = (value: string) => (value === "stock-out" ? "Stock-Out" : "Stock-In");

const formatTimestamp = (value?: string) => {
  if (!value) return "—";

  const date = new Date(value);
  if (isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-GB", {
    timeZone: "Asia/Kolkata",
  });
};


const getReceiptTotals = (receipt: Receipt) => {
  const totalQty = receipt.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalValue = receipt.items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const units = Array.from(
    new Set(receipt.items.map((item) => String(item.unit || "").trim()).filter(Boolean))
  );
  return { totalQty, totalValue, units };
};

export default function InventoryReceiptsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Receipt | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);



  const handleClearDates = () => {
    setFromDate("");
    setToDate("");
    setCurrentPage(1);
  };

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/inventory/categories`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data)) setCategories(data);
      } catch {
        // silent fail – categories are optional
      }
    };
    loadCategories();
  }, [base]);

  // Load receipts with filters
  useEffect(() => {
    const loadReceipts = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (typeFilter) params.set("type", typeFilter);
        if (categoryFilter) params.set("category", categoryFilter);
        if (fromDate) params.set("startDate", fromDate);
        if (toDate) params.set("endDate", toDate);

        const qs = params.toString();
        const url = `${base}/inventory/receipts${qs ? `?${qs}` : ""}`;

        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(url, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });

        if (!res.ok) throw new Error("Failed to load receipts");

        const data = await res.json();
        setReceipts(Array.isArray(data) ? data : []);
        setError(null);
      } catch (err: any) {
        setError(err.message || "Failed to load receipts");
      } finally {
        setLoading(false);
      }
    };

    loadReceipts();
  }, [base, typeFilter, categoryFilter, fromDate, toDate]);

  const sortedReceipts = useMemo(() => {
    return receipts
      .filter((r) => {
        if (!search) return true;

        const q = search.toLowerCase();

        const id = r.id?.toLowerCase?.() || "";
        const type = r.type?.toLowerCase?.() || "";

        return id.includes(q) || type.includes(q);
      })
      .sort((a, b) => {
        const aMs = Date.parse(a.createdAt || "") || 0;
        const bMs = Date.parse(b.createdAt || "") || 0;
        return bMs - aMs;
      });
  }, [receipts, search]);





  const handleDownloadExcel = () => {
    if (!sortedReceipts.length) {
      alert("No receipts to export");
      return;
    }

    try {
      const rows = sortedReceipts.map((r) => {
        const totals = getReceiptTotals(r);
        return {
          "Receipt ID": r.id,
          Type: formatReceiptType(r.type),
          "Created At": formatTimestamp(r.createdAt),
          Items: r.items.length,
          "Total Quantity": totals.totalQty,
          "Total Value": totals.totalValue,
          Status: r.status || "",
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Receipts");

      const today = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(workbook, `Inventory_Receipts_${today}.xlsx`);
    } catch (err) {
      console.error("Excel export failed:", err);
      alert("Failed to generate Excel file");
    }
  };

  const totalPages = Math.ceil(sortedReceipts.length / itemsPerPage);

  const paginatedReceipts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return sortedReceipts.slice(start, end);
  }, [sortedReceipts, currentPage]);


  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="Inventory Receipts"
        subtitle="Stock-in receipts and stock-out issue requests"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="p-5 space-y-4">

        {/* ROW 1 — Type + Category + Search + Filter */}
        <div className="flex flex-wrap items-center gap-3">

          {/* Type */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Types</option>
            <option value="stock-in">Stock-In</option>
            <option value="stock-out">Stock-Out</option>
          </select>

          {/* Category */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Search */}
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by Receipt ID or Type"
            className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />

          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(prev => !prev)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Filter
          </button>

        </div>


        {/* ROW 2 — DATE FILTERS (toggle) */}
        {showFilters && (
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">

            <DateInput
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              placeholder="From Date"
            />

            <DateInput
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              placeholder="To Date"
            />

            <button
              type="button"
              onClick={handleClearDates}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Clear
            </button>

          </div>
        )}

      </Card>


      <Card className="p-5">
        <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h3 className="text-lg font-semibold text-slate-900">
            Receipts ({sortedReceipts.length})
          </h3>

          <div className="flex items-center gap-4">
            {error && <p className="text-sm text-rose-600">{error}</p>}

            <button
              onClick={handleDownloadExcel}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" />
              Download Excel
            </button>

          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-500">Loading receipts...</p>
        ) : sortedReceipts.length === 0 ? (
          <p className="py-8 text-center text-slate-500">No receipts found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-2 py-2 whitespace-nowrap">Sl No.</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">Type</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">Receipt ID</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">Created At</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">Items</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">Total Qty</th>
                  <th className="px-4 py-3 text-left font-medium text-slate-600">Total Value</th>
                  <th className="px-4 py-3 text-center font-medium text-slate-600">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginatedReceipts.map((receipt, index) => {

                  const totals = getReceiptTotals(receipt);
                  return (
                    <tr key={receipt.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-2 py-3 text-slate-600">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatReceiptType(receipt.type)}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">{receipt.id}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {receipt.createdAt ? formatTimestamp(receipt.createdAt) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{receipt.items.length}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{totals.totalQty}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 font-medium">{formatValue(totals.totalValue)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <button
                          onClick={() => setSelected(receipt)}
                          className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          aria-label="View details"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {!loading && sortedReceipts.length > itemsPerPage && (
              <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
                {/* Showing text */}
                <div className="text-sm text-slate-700">
                  Showing{" "}
                  <span className="font-semibold">
                    {(currentPage - 1) * itemsPerPage + 1}
                  </span>
                  –
                  <span className="font-semibold">
                    {Math.min(currentPage * itemsPerPage, sortedReceipts.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold">
                    {sortedReceipts.length}
                  </span>{" "}
                  receipts
                </div>

                {/* Pagination buttons */}
                <div className="flex items-center gap-2">
                  {/* Previous */}
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="rounded border px-2 py-1 disabled:opacity-50"
                  >
                    Previous
                  </button>

                  {/* Sliding page numbers (max 3) */}
                  {(() => {
                    const maxVisible = 3;

                    let startPage = Math.max(currentPage - 1, 1);
                    let endPage = Math.min(startPage + maxVisible - 1, totalPages);

                    if (endPage - startPage + 1 < maxVisible) {
                      startPage = Math.max(endPage - maxVisible + 1, 1);
                    }

                    return Array.from(
                      { length: endPage - startPage + 1 },
                      (_, i) => startPage + i
                    ).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`rounded border px-3 py-1 ${currentPage === page
                          ? "bg-emerald-600 text-white"
                          : "bg-white hover:bg-slate-100"
                          }`}
                      >
                        {page}
                      </button>
                    ));
                  })()}

                  {/* Next */}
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

          </div>
        )}
      </Card>

      {/* Receipt Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >

            {/* ===== Modal Header ===== */}
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <div>
                <p className="text-sm font-medium text-slate-500">Receipt Details</p>
                <h2 className="text-xl font-bold text-slate-900">{selected.id}</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => selected && handleDownloadPDF(selected)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Download PDF
                </button>

                <button
                  onClick={() => setSelected(null)}
                  className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
            </div>

            {/* ===== Modal Body ===== */}
            <div className="space-y-4 p-6 text-sm text-slate-700">

              {/* Basic Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="font-semibold">Type:</span>{" "}
                  {formatReceiptType(selected.type)}
                </div>

                <div>
                  <span className="font-semibold">Created At:</span>{" "}
                  {formatTimestamp(selected.createdAt)}
                </div>

                <div>
                  <span className="font-semibold">Created By:</span>{" "}
                  {selected.user?.role || "—"}{" "}
                  {selected.user?.level && `(${selected.user.level})`}
                </div>

                {selected.status && (
                  <div>
                    <span className="font-semibold">Status:</span> {selected.status}
                  </div>
                )}
              </div>

              {/* Items Section */}
              <div className="rounded-xl bg-slate-50 p-4">
                <h4 className="mb-3 font-semibold text-slate-800">Items</h4>

                <div className="space-y-4">
                  {selected.items.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="rounded-lg border border-slate-200 bg-white p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">
                          {item.category}
                        </span>
                      </div>

                      <p className="mb-3 text-xs text-slate-600">
                        Qty: <strong>{cleanNumber(item.quantity)}</strong> | Value:{" "}
                        <strong>{formatValue(item.value)}</strong> | Unit:{" "}
                        {item.unit || "—"}
                      </p>

                      {item.batches && item.batches.length > 0 ? (
                        <div className="mt-3 overflow-x-auto">
                          <table className="min-w-full text-xs">
                            <thead className="bg-slate-100">
                              <tr className="text-left text-slate-600">
                                <th className="px-3 py-2">Batch</th>
                                <th className="px-3 py-2">Qty</th>
                                <th className="px-3 py-2">Expiry</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {item.batches.map((batch, bIdx) => (
                                <tr key={bIdx} className="text-slate-700">
                                  <td className="px-3 py-2">
                                    {batch.batchNumber || "N/A"}
                                  </td>
                                  <td className="px-3 py-2">
                                    {batch.quantity ?? 0}
                                  </td>
                                  <td className="px-3 py-2">
                                    {batch.expiryDate || "N/A"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs italic text-slate-500">
                          No batch information
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Total Quantity
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {getReceiptTotals(selected).totalQty}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Total Value
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {formatValue(getReceiptTotals(selected).totalValue)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-slate-500">
                    Units Used
                  </p>
                  <p className="text-base font-medium text-slate-800">
                    {getReceiptTotals(selected).units.join(", ") || "—"}
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}