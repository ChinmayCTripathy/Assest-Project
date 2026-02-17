"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation"; // ← Added for redirection
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import PageHeader from "@/app/components/PageHeader";
import { Download } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";
import Link from "next/link";

const toneClasses: Record<string, string> = {
  critical: "bg-rose-50 border border-rose-100 text-rose-700",
  high: "bg-amber-50 border border-amber-100 text-amber-700",
  medium: "bg-blue-50 border border-blue-100 text-blue-700",
  low: "bg-emerald-50 border border-emerald-100 text-emerald-700",
};

export default function ExpiryAlertsPage() {
  const router = useRouter(); // ← Initialize router for navigation
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";

  const [cards, setCards] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Disposal Modal States
  const [disposalItem, setDisposalItem] = useState<any | null>(null);
  const [disposeQty, setDisposeQty] = useState("");
  const [disposalReason, setDisposalReason] = useState("");
  const [disposalMethod, setDisposalMethod] = useState("");
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().split("T")[0]);
  const [disposedBy, setDisposedBy] = useState("System Admin");
  const [remarks, setRemarks] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const disposalModalRef = useRef<HTMLDivElement>(null);


  // 1️⃣ states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // 2️⃣ FILTER FIRST
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const searchLower = searchQuery.toLowerCase().trim();

      const matchesSearch =
        !searchLower ||
        item.name.toLowerCase().includes(searchLower) ||
        String(item.qty).includes(searchLower) ||
        item.batch.toLowerCase().includes(searchLower) ||
        item.severity.toLowerCase().includes(searchLower);

      const exp = new Date(item.expiry).getTime();
      const afterFrom = fromDate ? exp >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate
        ? exp <= new Date(toDate + "T23:59:59").getTime()
        : true;

      return matchesSearch && afterFrom && beforeTo;
    });
  }, [items, searchQuery, fromDate, toDate]);


  // 3️⃣ PAGINATION AFTER FILTER
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedItems = filteredItems.slice(startIndex, endIndex);

  const startItem = filteredItems.length === 0 ? 0 : startIndex + 1;
  const endItem = Math.min(endIndex, filteredItems.length);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, fromDate, toDate]);


  // Click outside to close modal
  useEffect(() => {
    if (!disposalItem) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (disposalModalRef.current && !disposalModalRef.current.contains(event.target as Node)) {
        setDisposalItem(null);
        resetDisposalForm();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [disposalItem]);



  const resetDisposalForm = () => {
    setDisposeQty("");
    setDisposalReason("");
    setDisposalMethod("");
    setDisposalDate(new Date().toISOString().split("T")[0]);
    setDisposedBy("System Admin");
    setRemarks("");
    setConfirmed(false);
  };


  const handleTakeAction = (item: any) => {
    setDisposalItem(item);
    setDisposeQty(String(item.qty));
  };

  const handleSubmitDisposal = async () => {
    if (!confirmed) {
      alert("Please confirm the disposal is accurate.");
      return;
    }

    if (
      !disposalReason ||
      !disposalMethod ||
      !disposeQty ||
      Number(disposeQty) <= 0 ||
      Number(disposeQty) > disposalItem.qty
    ) {
      alert("Please fill all required fields correctly and ensure quantity is valid.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: disposalItem.name,
        batch: disposalItem.batch,
        quantityDisposed: Number(disposeQty),
        originalQuantity: disposalItem.qty,
        reason: disposalReason,
        method: disposalMethod,
        disposalDate,
        disposedBy,
        remarks,
        expiry: disposalItem.expiry,
        severity: disposalItem.severity,
      };

      const cleanBase = base.replace(/\/+$/g, "");
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");

      const res = await fetch(`${cleanBase}/inventory/disposal-report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Disposal recording failed");
      }

      alert("Disposal recorded successfully!");

      // Close modal and reset form
      setDisposalItem(null);
      resetDisposalForm();

      // DIRECT REDIRECT – MAIN FIX
      router.push("/admin/inventory/disposal-report");

      return;

    } catch (err: any) {
      alert(err.message || "Failed to record disposal");
    } finally {
      setIsSubmitting(false);
    }
  };


  // Load initial data
  useEffect(() => {
    const load = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/inventory/expiry-alerts`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        const data = await res.json();
        setCards(data.cards || []);
        setItems(data.items || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  // Helper for consistent CSV date formatting (DD-MM-YYYY)
  const formatCsvDate = (value: string) => {
    if (!value) return "";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value; // Return original if invalid
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  // Client-side CSV Export
  const handleExportCSV = () => {
    const headers = ["Item Name", "Quantity", "Batch Number", "Expiry Date", "Days Left", "Severity"];
    const rows = filteredItems.map((i) => [
      i.name,
      i.qty,
      i.batch,
      formatCsvDate(i.expiry),
      i.days,
      i.severity,
    ]);

    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      csvContent += row.map((field) => `"${field}"`).join(",") + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `expiry-alerts-report-${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expiry Alerts"
        subtitle="Items nearing expiry date"
        backHref="/admin/inventory/stock-dashboard"
      />

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const key = card.label.toLowerCase().includes("critical")
            ? "critical"
            : card.label.toLowerCase().includes("high")
              ? "high"
              : card.label.toLowerCase().includes("medium")
                ? "medium"
                : "low";

          return (
            <Card key={card.label} className={`p-4 ${toneClasses[key]}`}>
              <p className="text-sm font-semibold">{card.label}</p>
              <p className="mt-2 text-2xl font-bold">{card.value}</p>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className="text-amber-600">⚠️</span>
            <h3 className="text-lg font-semibold text-slate-900">
              Expiring Items ({filteredItems.length})
            </h3>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <input
              type="text"
              placeholder="Search by Item Name, Quantity, Batch, or Severity"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-96 px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            />

            <div className="flex gap-3 items-center whitespace-nowrap">
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                Filters {showFilters ? "▲" : "▼"}
              </button>

              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition"
              >
                <Download className="h-4 w-4" />
                Export Report
              </button>

              <Link href="/admin/inventory/disposal-report">
                <button className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition whitespace-nowrap">
                  View Disposal History
                </button>
              </Link>
            </div>

          </div>
        </div>

        {showFilters && (
          <div className="grid gap-4 rounded-lg border border-slate-100 bg-slate-50 p-4 md:grid-cols-5 items-end">
            {/* Expiry From */}
            <div className="md:col-span-2">
              <DateInput
                label="Expiry From"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            {/* Expiry Until */}
            <div className="md:col-span-2">
              <DateInput
                label="Expiry Until"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            {/* Clear button */}
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              disabled={!fromDate && !toDate}
              className="h-10 w-fit self-end rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        )}


        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-slate-600 font-medium">
                <th className="px-3 py-2 w-12">S.No</th>

                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3 text-center">Quantity</th>
                <th className="px-4 py-3">Batch Number</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3 text-center">Days Left</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    No expiring items found matching your search and filters.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, index) => (

                  <tr key={`${item.name}-${item.batch}`} className="hover:bg-slate-50 transition">
                    <td className="px-3 py-2">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{item.name}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-900">{item.qty}</td>
                    <td className="px-4 py-3 text-slate-700">{item.batch}</td>
                    <td className="px-4 py-3 text-slate-700">{item.expiry}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`font-semibold ${item.days <= 30
                          ? "text-rose-600"
                          : item.days <= 90
                            ? "text-amber-600"
                            : "text-slate-700"
                          }`}
                      >
                        {item.days} days
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={item.severity} tone={item.severity.toLowerCase()} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleTakeAction(item)}
                        className="rounded-lg border border-slate-300 px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                      >
                        Take Action
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filteredItems.length > itemsPerPage && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            <div>
              Showing{" "}
              <span className="font-semibold">{startItem}</span>–
              <span className="font-semibold">{endItem}</span>{" "}
              of{" "}
              <span className="font-semibold">{filteredItems.length}</span> items
            </div>

            <div className="flex items-center gap-2">
              {/* Previous */}
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="rounded border px-2 py-1 disabled:opacity-50"
              >
                Previous
              </button>

              {/* Sliding page numbers */}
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
                      ? "bg-[#00133c] text-white"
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

      </Card>

      {/* Disposal Modal */}
      {disposalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div
            ref={disposalModalRef}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Icon */}
            <button
              onClick={() => {
                setDisposalItem(null);
                resetDisposalForm();
              }}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Record Disposal</h3>
            <p className="text-sm text-slate-600 mb-4">
              Item: <strong>{disposalItem.name}</strong> (Batch: {disposalItem.batch}) – Expires: {disposalItem.expiry}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Quantity to Dispose *</label>
                <input
                  type="number"
                  min="1"
                  max={disposalItem.qty}
                  value={disposeQty}
                  onChange={(e) => setDisposeQty(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                  placeholder={`Max: ${disposalItem.qty}`}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Reason for Disposal *</label>
                <select
                  value={disposalReason}
                  onChange={(e) => setDisposalReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Select reason</option>
                  <option value="Expired">Expired</option>
                  <option value="Damaged">Damaged</option>
                  <option value="Quality Issue">Quality Issue</option>
                  <option value="Recalled">Recalled</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Disposal Method *</label>
                <select
                  value={disposalMethod}
                  onChange={(e) => setDisposalMethod(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Select method</option>
                  <option value="Destroyed">Destroyed</option>
                  <option value="Incinerated">Incinerated</option>
                  <option value="Returned to Supplier">Returned to Supplier</option>
                  <option value="Donated">Donated</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Date of Disposal</label>
                <input
                  type="date"
                  value={disposalDate}
                  onChange={(e) => setDisposalDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Disposed By</label>
                <input
                  type="text"
                  value={disposedBy}
                  onChange={(e) => setDisposedBy(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">Remarks (Optional)</label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm resize-none"
                  placeholder="Any additional notes..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="confirm"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="h-4 w-4"
                />
                <label htmlFor="confirm" className="text-sm text-slate-700">
                  I confirm that this disposal is accurate and authorized.
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSubmitDisposal}
                disabled={isSubmitting}
                className="rounded-lg bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Recording..." : "Record Disposal"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}