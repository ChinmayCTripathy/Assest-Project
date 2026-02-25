"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card } from "@/app/components/Card";
import { Download, UploadCloud } from "lucide-react";
import ImportModal from "@/app/components/ImportModal";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

import {
  deriveInventoryStatus,
  getInventoryTotalQuantity,
  inventoryStatusLabels,
  inventoryStatusOrder,
  inventoryStatusStyles,
  type InventoryStatusKey,
} from "@/app/lib/inventoryStatus";
import PageHeader from "@/app/components/PageHeader";
import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";

type WarehouseBatch = { batchNumber?: string; quantity?: number; expiryDate?: string };
type WarehouseRow = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  location: string;
  value: string;
  status: string;
  minRequired?: number;
  reorderPoint?: number;
  maxLimit?: number;
  batches?: WarehouseBatch[];
  batchNumber?: string;
  expiryDate?: string;
};

// For grouping items by name across locations
type LocationEntry = { location: string; quantity: number; id: string };
type GroupedItem = {
  name: string;
  category: string;
  unit: string;
  value: number;
  totalQuantity: number;
  locations: LocationEntry[];
  representativeRow: WarehouseRow;
};

const badgeBase = "inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold";
const statusPillBase = "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold";

export default function WarehouseInventoryPage() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<WarehouseRow[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<InventoryStatusKey | "">((searchParams.get("status") as InventoryStatusKey) || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [batchInfoItem, setBatchInfoItem] = useState<WarehouseRow | null>(null);
  const [locationsModalItem, setLocationsModalItem] = useState<GroupedItem | null>(null);
  const [role, setRole] = useState("admin"); // Default to admin, update in effect
  const [showImport, setShowImport] = useState(false);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const formatValue = (val: any) => {
    const num = Number(val) || 0;
    if (num === 0) return "Rs. 0";
    const crore = 10000000;
    const lakh = 100000;
    if (num >= crore) return `Rs. ${(num / crore).toFixed(1)} Cr`;
    if (num >= lakh) return `Rs. ${(num / lakh).toFixed(1)} L`;
    return `Rs. ${num.toLocaleString("en-IN")}`;
  };




  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;


  const filtered = useMemo(() => {
    return items.filter((row) => {
      const term = search.toLowerCase();
      const totalQuantity = getInventoryTotalQuantity(row);
      const statusLabel = inventoryStatusLabels[deriveInventoryStatus(row)];

      const matchesSearch = term
        ? [row.name, row.category, totalQuantity, row.unit, row.location, row.value, row.status, statusLabel]
          .map((field) => String(field).toLowerCase())
          .some((field) => field.includes(term))
        : true;

      const matchesCategory = category ? row.category === category : true;
      const matchesStatus = status ? deriveInventoryStatus(row) === status : true;

      const fromDate = searchParams.get("fromDate");
      const toDate = searchParams.get("toDate");
      let matchesDate = true;
      if (fromDate || toDate) {
        // Fallback to Unix epoch if somehow missing dates so it doesn't crash
        const itemDate = new Date((row as any).createdAt || (row as any).updatedAt || 0).getTime();

        if (fromDate) {
          const fromTime = new Date(fromDate).getTime();
          matchesDate = matchesDate && itemDate >= fromTime;
        }
        if (toDate) {
          // Add 24 hours to include the whole end date
          const toTime = new Date(toDate).getTime() + 86400000;
          matchesDate = matchesDate && itemDate < toTime;
        }
      }

      return matchesSearch && matchesCategory && matchesStatus && matchesDate;
    });
  }, [items, search, category, status, searchParams]);

  // Group filtered items by name, aggregating quantities per location
  const groupedItems = useMemo(() => {
    const groups: Record<string, GroupedItem> = {};
    for (const row of filtered) {
      const key = row.name.trim().toLowerCase();
      if (!groups[key]) {
        groups[key] = {
          name: row.name,
          category: row.category,
          unit: row.unit,
          value: Number(row.value) || 0,
          totalQuantity: 0,
          locations: [],
          representativeRow: row,
        };
      }
      const grp = groups[key];
      const qty = getInventoryTotalQuantity(row);
      grp.totalQuantity += qty;
      grp.value += Number(row.value) || 0;
      grp.locations.push({ location: row.location, quantity: qty, id: row.id });
    }
    return Object.values(groups);
  }, [filtered]);

  const totalPages = Math.ceil(groupedItems.length / itemsPerPage);


  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return groupedItems.slice(start, end);
  }, [groupedItems, currentPage]);

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, groupedItems.length);


  const downloadBatchPdf = () => {
    if (!batchInfoItem) return;

    const doc = new jsPDF("p", "pt", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();

    /* ================= TITLE ================= */
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Batch Details", pageWidth / 2, 40, { align: "center" });

    /* ================= INFO BOX ================= */
    const startY = 70;

    doc.setDrawColor(220);
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(40, startY, pageWidth - 80, 80, 6, 6, "F");

    doc.setFontSize(12);
    doc.setTextColor(40);

    doc.text(`Item :`, 55, startY + 25);
    doc.text(`${batchInfoItem.name}`, 120, startY + 25);

    doc.text(`Total Quantity :`, 55, startY + 45);
    doc.text(`${batchTotalQty}`, 150, startY + 45);

    doc.text(`Total Value :`, 55, startY + 65);
    doc.text(`${formatValue(batchInfoItem.value)}`, 135, startY + 65);

    /* ================= TABLE ================= */
    if (batchList.length > 0) {
      const tableData = batchList.map((batch) => [
        batch.batchNumber || "N/A",
        batch.quantity ?? 0,
        formatDateDMY(batch.expiryDate),
      ]);

      autoTable(doc, {
        startY: startY + 100,
        head: [["Batch Number", "Quantity", "Expiry Date"]],
        body: tableData,
        theme: "grid",
        styles: {
          fontSize: 11,
          cellPadding: 8,
        },
        headStyles: {
          fillColor: [46, 134, 193], // blue header
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [245, 247, 250],
        },
        margin: { left: 40, right: 40 },
      });
    }

    doc.save(`${batchInfoItem.name}_batch_details.pdf`);
  };


  useEffect(() => {
    setCurrentPage(1);
  }, [search, category, status]);



  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const url = new URL(`${base}/inventory/warehouse`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(url.toString(), {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        if (!res.ok) throw new Error("Failed to load inventory");
        const data = await res.json();
        setItems(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load inventory");
      } finally {
        setLoading(false);
      }
    };
    load();
    const r = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    if (r) setRole(r);
  }, [base, search]);

  const categories = useMemo(() => Array.from(new Set(items.map((item) => item.category))).sort(), [items]);
  const statusCounts = useMemo(() => {
    const counts: Record<InventoryStatusKey, number> = {
      low: 0,
      overstock: 0,
      in_stock: 0,
    };
    items.forEach((item) => {
      const key = deriveInventoryStatus(item);
      counts[key] += 1;
    });
    return counts;
  }, [items]);

  const formatDateDMY = (dateStr?: string) => {
    if (!dateStr) return "N/A";

    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr; // fallback if invalid

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  };


  const exportExcel = () => {
    const data = filtered.map((row, index) => ({
      "Sl No": index + 1,
      "Item Name": row.name,
      Category: row.category,
      Quantity: getInventoryTotalQuantity(row),
      Unit: row.unit,
      Location: row.location,
      Value: row.value,
      Status: inventoryStatusLabels[deriveInventoryStatus(row)],
    }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Warehouse Inventory");

    // Generate file
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const fileData = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(fileData, "warehouse_inventory.xlsx");
  };



  const getBatchList = (item: WarehouseRow) => {
    if (item.batches && item.batches.length > 0) return item.batches;
    const batchNumber = item.batchNumber || "";
    const expiryDate = item.expiryDate || "";
    if (!batchNumber && !expiryDate) return [];
    return [
      {
        batchNumber: batchNumber || "N/A",
        quantity: getInventoryTotalQuantity(item),
        expiryDate,
      },
    ];
  };
  const batchList = batchInfoItem ? getBatchList(batchInfoItem) : [];
  const batchTotalQty = batchList.reduce((sum, batch) => sum + (Number(batch.quantity) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader title="Warehouse Inventory" subtitle="Complete inventory listing with details" backHref="/admin/inventory/stock-dashboard" />
      {role !== "auditor" && (
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/inventory/stock-in" className={`${badgeBase} bg-emerald-600 text-white cta-button`}>
            <ArrowUpRight className="h-4 w-4" /> Stock In
          </Link>
          <Link href="/admin/inventory/stock-out" className={`${badgeBase} bg-blue-600 text-white cta-button`}>
            <ArrowDownRight className="h-4 w-4" /> Stock Out
          </Link>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        <Card className={`p-4 ${inventoryStatusStyles.overstock}`}>
          <p className="text-sm font-semibold">{inventoryStatusLabels.overstock}</p>
          <p className="mt-2 text-2xl font-semibold">{statusCounts.overstock}</p>
          <p className="mt-1 text-sm font-semibold">Qty &gt; Max Recommended</p>
        </Card>
        <Card className={`p-4 ${inventoryStatusStyles.low}`}>
          <p className="text-sm font-semibold">{inventoryStatusLabels.low}</p>
          <p className="mt-2 text-2xl font-semibold">{statusCounts.low}</p>
          <p className="mt-1 text-sm font-semibold">Qty &lt; Min Required</p>
        </Card>
        <Card className={`p-4 ${inventoryStatusStyles.in_stock}`}>
          <p className="text-sm font-semibold">{inventoryStatusLabels.in_stock}</p>
          <p className="mt-2 text-2xl font-semibold">{statusCounts.in_stock}</p>
          <p className="mt-1 text-sm font-semibold">Reorder &le; Qty &le; Max Recommended</p>
        </Card>
      </div>
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex w-full flex-col gap-2 md:flex-row md:items-center">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-64"
              placeholder="Search by item, category, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 md:pl-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InventoryStatusKey | "")}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Status</option>
                {inventoryStatusOrder.map((key) => (
                  <option key={key} value={key}>
                    {inventoryStatusLabels[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={exportExcel}
            className="self-start md:self-auto inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 transition"
          >
            <Download className="h-4 w-4" />
            Download Excel
          </button>

          {/* Import Data Button */}
          {role !== "auditor" && (
            <button
              onClick={() => setShowImport(true)}
              className="self-start md:self-auto inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              <UploadCloud className="h-4 w-4" />
              Import Data
            </button>
          )}

        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2 whitespace-nowrap">Sl No.</th>
                <th className="px-2 py-2">Item Name</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Quantity</th>
                <th className="px-2 py-2">Unit</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2">Value</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-2 py-4 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              )}
              {error && !loading && (
                <tr>
                  <td colSpan={7} className="px-2 py-4 text-center text-rose-600">
                    {error}
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                groupedItems.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-2 py-4 text-center text-slate-500">
                      No items match your filters.
                    </td>
                  </tr>
                )}
              {!loading &&
                !error &&
                paginatedItems.map((grp, index) => (
                  <tr key={grp.name + index} className="text-slate-800">
                    <td className="px-2 py-2">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                    <td className="px-2 py-2">{grp.name}</td>
                    <td className="px-2 py-2 text-slate-600">{grp.category}</td>
                    <td className="px-2 py-2">{grp.totalQuantity}</td>
                    <td className="px-2 py-2 text-slate-600">{grp.unit}</td>
                    <td className="px-2 py-2 text-slate-600">
                      {grp.locations.length === 1 ? (
                        grp.locations[0].location
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLocationsModalItem(grp)}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          {grp.locations.length} Locations
                        </button>
                      )}
                    </td>
                    <td className="px-2 py-2 text-slate-900">{formatValue(grp.value)}</td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-2">
                        <span className={`${statusPillBase} ${inventoryStatusStyles[deriveInventoryStatus(grp.representativeRow)]}`}>
                          {inventoryStatusLabels[deriveInventoryStatus(grp.representativeRow)]}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBatchInfoItem(grp.representativeRow)}
                          className="rounded-full border border-slate-200 p-1 text-slate-600 hover:bg-slate-50"
                          aria-label="View batch details"
                        >
                          <Info className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > itemsPerPage && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            <div>
              Showing{" "}
              <span className="font-semibold">{startItem}</span>–
              <span className="font-semibold">{endItem}</span>{" "}
              of{" "}
              <span className="font-semibold">{filtered.length}</span> items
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

              {/* Page numbers */}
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
      {batchInfoItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          onClick={() => setBatchInfoItem(null)}
        >
          <div
            className="relative w-full max-w-xl"
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
          >
            <Card className="p-6 shadow-xl">
              {/* Top-right buttons */}
              <div className="absolute top-3 right-3 flex gap-2">
                {/* Download PDF Button */}
                <button
                  onClick={downloadBatchPdf}
                  className="rounded-md bg-green-600 px-3 py-2 text-white text-sm font-semibold hover:bg-green-700"
                  aria-label="Download PDF"
                >
                  Download PDF
                </button>


                {/* Cross Button */}
                <button
                  onClick={() => setBatchInfoItem(null)}
                  className="rounded-full p-1 text-slate-600 hover:bg-slate-100"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              {/* Modal Header */}
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold text-slate-900">Batch Details</h3>
                <p className="text-sm text-slate-600">{batchInfoItem.name}</p>
              </div>

              {/* Total Quantity & Value */}
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">Total Quantity:</span>{" "}
                  {batchTotalQty}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Total Value:</span>{" "}
                  {formatValue(batchInfoItem.value)}
                </p>
              </div>

              {/* Batch Table */}
              <div className="mt-4 overflow-x-auto">
                {batchList.length === 0 ? (
                  <p className="text-sm text-slate-600">No batch details available.</p>
                ) : (
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr className="text-left text-slate-600 font-medium">
                        <th className="px-3 py-2">Batch Number</th>
                        <th className="px-3 py-2">Quantity</th>
                        <th className="px-3 py-2">Expiry Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {batchList.map((batch, idx) => (
                        <tr key={`${batch.batchNumber}-${idx}`} className="hover:bg-slate-50">
                          <td className="px-3 py-3">{batch.batchNumber || "N/A"}</td>
                          <td className="px-3 py-3">{batch.quantity ?? 0}</td>
                          <td className="px-3 py-3">{formatDateDMY(batch.expiryDate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Locations Modal */}
      {locationsModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg">
            <Card className="relative p-6">
              <button
                onClick={() => setLocationsModalItem(null)}
                className="absolute top-3 right-3 rounded-full p-1 text-slate-600 hover:bg-slate-100"
                aria-label="Close"
              >
                ×
              </button>

              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold text-slate-900">Stock Locations</h3>
                <p className="text-sm text-slate-600">{locationsModalItem.name}</p>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">Total Quantity:</span>{" "}
                  {locationsModalItem.totalQuantity}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Locations:</span>{" "}
                  {locationsModalItem.locations.length}
                </p>
              </div>

              <div className="mt-4 max-h-64 overflow-auto rounded border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-100 text-left text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Location</th>
                      <th className="px-3 py-2">Quantity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {locationsModalItem.locations.map((loc, idx) => (
                      <tr key={loc.id || idx} className="hover:bg-slate-50">
                        <td className="px-3 py-3">{loc.location}</td>
                        <td className="px-3 py-3 font-semibold">{loc.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} collection="inventory" onSuccess={() => { setShowImport(false); window.location.reload(); }} />
    </div>
  );
}
