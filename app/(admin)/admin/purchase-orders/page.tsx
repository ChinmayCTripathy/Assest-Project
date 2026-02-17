"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { DateInput } from "@/app/components/DateInput";
import { Info } from "lucide-react";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type PO = {
  id: string;
  item: string;
  currentStock: number;
  minRequired: number;
  reorderPoint: number;
  to: string;
  from: string;
  date: string;
  quantity: number;
  purchasedQuantity: number;
  status: "created" | "submitted" | "approved" | "partial" | "completed" | "failed";
  createdAt: string;
  createdBy: string;
};

export default function PurchaseOrdersPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [list, setList] = useState<PO[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState(""); // ← New search state
  const router = useRouter();

  const [selectedPO, setSelectedPO] = useState<PO | null>(null);

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  // 1️⃣ First, filtered useMemo
  const filtered = useMemo(() => {
    return list.filter((po) => {
      const matchesSearch = !searchQuery.trim()
        ? true
        : po.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        po.item.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (po.to || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (po.from || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (po.createdBy || "").toLowerCase().includes(searchQuery.toLowerCase());

      const created = new Date(po.createdAt).getTime();
      const afterFrom = fromDate ? created >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate
        ? created <= new Date(toDate + "T23:59:59").getTime()
        : true;

      return matchesSearch && afterFrom && beforeTo;
    });
  }, [list, searchQuery, fromDate, toDate]);

  // 2️⃣ Then, pagination logic
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const downloadPOPdf = (po: PO) => {
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text("Purchase Order Details", 14, 20);

    // Table rows
    const rows = [
      ["PO ID", po.id],
      ["Item", po.item],
      ["Quantity", po.quantity.toString()],
      ["To (Supplier)", po.to || "-"],
      ["From", po.from || "-"],
      ["Order Date", formatDate(po.date)],
      ["Created", new Date(po.createdAt).toLocaleDateString()],
      ["Created By", po.createdBy || "-"],
      ["Current Stock", po.currentStock.toString()],
      ["Min Required", po.minRequired.toString()],
      ["Reorder Point", po.reorderPoint.toString()],
    ];

    autoTable(doc, {
      startY: 30,
      head: [["Field", "Value"]],
      body: rows,
      theme: "grid",
      styles: { fontSize: 11 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
    });

    doc.save(`${po.id}-purchase-order.pdf`);
  };

  // 3️⃣ Reset page on filters/search
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, fromDate, toDate]);



  useEffect(() => {
    const load = async () => {
      try {
        const role =
          typeof window !== "undefined"
            ? sessionStorage.getItem("userRole") || localStorage.getItem("userRole")
            : null;

        if (role === "warehouse") {
          router.replace("/admin/dashboard");
          return;
        }

        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/purchase-orders`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(role ? { "x-user-role": role } : {}),
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });

        if (!res.ok) {
          console.error("Failed to fetch purchase orders");
          return;
        }

        const data = await res.json();

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.data)
            ? data.data
            : [];

        const ordered = list.sort(
          (a: PO, b: PO) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        setList(ordered);
      } catch (err) {
        console.error("Error loading purchase orders:", err);
      }
    };

    if (base) load();
  }, [base, router]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";

    const date = new Date(dateStr);
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();

    return `${dd}/${mm}/${yyyy}`;
  };


  const formatCsvDate = (value: string) => {
    const trimmed = String(value || "").trim();
    if (!trimmed) return "";

    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const [, yyyy, mm, dd] = isoMatch;
      return `${dd}/${mm}/${yyyy}`;
    }

    const parsed = Date.parse(trimmed);
    if (Number.isNaN(parsed)) return trimmed;

    const istMs = parsed + 330 * 60 * 1000;
    const date = new Date(istMs);

    const dd = String(date.getUTCDate()).padStart(2, "0");
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = date.getUTCFullYear();

    return `${dd}/${mm}/${yyyy}`;
  };


  const formatCsvDateTime = (value: string) => {
    const trimmed = String(value || "").trim();
    if (!trimmed) return "";
    const parsed = Date.parse(trimmed);
    if (Number.isNaN(parsed)) return trimmed;
    const istMs = parsed + 330 * 60 * 1000;
    const date = new Date(istMs);
    const dd = String(date.getUTCDate()).padStart(2, "0");
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = date.getUTCFullYear();
    const hh = String(date.getUTCHours()).padStart(2, "0");
    const min = String(date.getUTCMinutes()).padStart(2, "0");
    const ss = String(date.getUTCSeconds()).padStart(2, "0");
    return `${dd}-${mm}-${yyyy} ${hh}:${min}:${ss}`;
  };

  // Client-side CSV download
  const downloadCSV = () => {
    const headers = [
      "PO ID",
      "Item",
      "To (Supplier)",
      "From",
      "Date",
      "Quantity",
      "Created By",
      "Created At",
    ];

    const rows = filtered.map((po) => [
      po.id,
      po.item,
      po.to || "-",
      po.from || "-",
      formatCsvDate(po.date),
      po.quantity,
      po.createdBy || "-",
      formatCsvDateTime(po.createdAt),
    ]);

    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      csvContent += row.map((field) => `"${field}"`).join(",") + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "purchase-orders.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openDetails = (po: PO) => setSelectedPO(po);
  const closeDetails = () => setSelectedPO(null);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Purchase Orders"
        subtitle="Replenishment requests"
        backHref="/admin/low-stock-alerts"
      />

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
          <p className="text-sm text-slate-600">
            {filtered.length} purchase order{filtered.length !== 1 ? "s" : ""}
          </p>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* ← NEW SEARCH BOX */}
            <input
              type="text"
              placeholder="Search by PO ID, Item, Supplier, Requester, or Created By..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-96 px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            />

            <div className="flex gap-3">
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                Filters {showFilters ? "▲" : "▼"}
              </button>

              <button
                onClick={downloadCSV}
                className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download CSV
              </button>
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

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr className="text-left text-slate-600 font-medium">
                <th className="px-3 py-2 w-12">S.No</th>
                <th className="py-3 pl-4 pr-3">PO ID</th>
                <th className="py-3 px-3">Item</th>
                <th className="py-3 px-3">To</th>
                <th className="py-3 px-3">From</th>
                <th className="py-3 px-3 text-right">Qty</th>
                <th className="py-3 px-3">Created By</th>
                <th className="py-3 px-3">Created At</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-center">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    No purchase orders found matching your search and filters.
                  </td>
                </tr>
              ) : (
                paginatedList.map((po, index) => (

                  <tr key={po.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </td>

                    <td className="py-3 pl-4 pr-3 font-semibold text-slate-900">{po.id}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{po.item}</td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {po.to || "-"}
                    </td>

                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {po.from || "-"}
                    </td>

                    <td className="py-3 px-3 text-right font-semibold text-slate-900">{po.quantity}</td>
                    <td className="py-3 px-3 text-slate-700">{po.createdBy || "-"}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {formatDate(po.createdAt)}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        {(() => {
                          const purchased = po.purchasedQuantity || 0;
                          const pending = Math.max(0, po.quantity - purchased);

                          let statusColor = "bg-blue-100 text-blue-700";
                          let statusText = "Pending";

                          if (po.status === "completed" || pending === 0) {
                            statusColor = "bg-green-100 text-green-700";
                            statusText = "Completed";
                          } else if (purchased > 0) {
                            statusColor = "bg-yellow-100 text-yellow-700";
                            statusText = "Partial";
                          } else if (po.status === "failed") {
                            statusColor = "bg-red-100 text-red-700";
                            statusText = "Failed";
                          }

                          return (
                            <>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor}`}>
                                {statusText}
                              </span>
                              <div className="flex flex-col text-[10px] items-center leading-tight mt-1">
                                <span className="text-emerald-600 font-medium">Purchased: {purchased}</span>
                                <span className="text-slate-500">Pending: {pending}</span>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => openDetails(po)}
                        className="inline-flex items-center justify-center rounded-full bg-slate-100 p-2 hover:bg-slate-200 transition"
                        title="View full details"
                      >
                        <Info className="h-4 w-4 text-slate-600" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalItems > ITEMS_PER_PAGE && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            {/* Showing X–Y of Z */}
            <div className="text-sm text-slate-700">
              Showing{" "}
              <span className="font-semibold">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span>–
              <span className="font-semibold">
                {Math.min(currentPage * ITEMS_PER_PAGE, totalItems)}
              </span>{" "}
              of <span className="font-semibold">{totalItems}</span> orders
            </div>

            {/* Pagination buttons */}
            <div className="flex items-center gap-2">
              {/* Previous button */}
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

              {/* Next button */}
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

      {/* Details Modal - unchanged */}
      {selectedPO && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 overflow-y-auto"
          onClick={closeDetails}
        >
          <div
            className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cross button at top-right */}
            <button
              onClick={closeDetails}
              className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-3xl text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition"
              title="Close"
            >
              <span className="pb-1 leading-none">&times;</span>
            </button>

            <h2 className="text-xl font-bold text-slate-900 mb-6 text-center">
              Purchase Order Details
            </h2>

            <div className="grid grid-cols-1 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="font-medium text-slate-500">PO ID</span>
                <span className="font-semibold text-slate-900">{selectedPO.id}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Item</span>
                <span className="font-semibold text-slate-900">{selectedPO.item}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Quantity</span>
                <span className="font-bold text-slate-900">{selectedPO.quantity}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">To (Supplier)</span>
                <span className="font-semibold text-slate-900">{selectedPO.to || "-"}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">From</span>
                <span className="font-semibold text-slate-900">{selectedPO.from || "-"}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Order Date</span>
                <span className="text-slate-800">{formatDate(selectedPO.date)}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Created</span>
                <span className="text-slate-800">
                  {formatDate(selectedPO.createdAt)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Status</span>
                <span className={`font-semibold capitalize ${selectedPO.status === 'completed' ? 'text-green-600' :
                  selectedPO.status === 'partial' ? 'text-yellow-600' :
                    selectedPO.status === 'failed' ? 'text-red-600' :
                      'text-blue-600'
                  }`}>
                  {selectedPO.status || "Pending"}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Purchased Qty</span>
                <span className="font-semibold text-emerald-600">{selectedPO.purchasedQuantity || 0}</span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Pending Qty</span>
                <span className="font-semibold text-slate-700">
                  {Math.max(0, selectedPO.quantity - (selectedPO.purchasedQuantity || 0))}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="font-medium text-slate-500">Created By</span>
                <span className="text-slate-800">{selectedPO.createdBy || "-"}</span>
              </div>

              <div className="mt-5 pt-4 border-t">
                <p className="text-xs font-semibold text-slate-600 mb-3">
                  Stock at Time of Order
                </p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-50 rounded p-2">
                    <p className="text-xs text-slate-500">Current</p>
                    <p className="font-bold text-slate-900">{selectedPO.currentStock}</p>
                  </div>
                  <div className="bg-slate-50 rounded p-2">
                    <p className="text-xs text-slate-500">Min Req.</p>
                    <p className="font-bold text-slate-900">{selectedPO.minRequired}</p>
                  </div>
                  <div className="bg-slate-50 rounded p-2">
                    <p className="text-xs text-slate-500">Reorder</p>
                    <p className="font-bold text-slate-900">{selectedPO.reorderPoint}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Download PDF button */}
            <div className="mt-6 flex justify-center">
              <button
                onClick={() => downloadPOPdf(selectedPO)} // implement this function
                className="rounded-lg bg-green-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}