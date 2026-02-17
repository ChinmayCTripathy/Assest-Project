"use client";

import { useEffect, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";
import { X } from 'lucide-react';

type LowStockItem = {
  item: string;
  currentStock: number;
  minRequired: number;
  reorderPoint: number;
};

export default function LowStockAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const router = useRouter();

  const [items, setItems] = useState<LowStockItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<LowStockItem[]>([]);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Only item name search
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<LowStockItem | null>(null);
  const ITEMS_PER_PAGE = 10;

  const [currentPage, setCurrentPage] = useState(1);


  const [formData, setFormData] = useState({
    to: "",
    from: "Warehouse Admin",
    date: new Date().toISOString().split("T")[0],
    quantity: "",
    status: "Active" as "Active" | "Inactive",
  });

  const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    filteredItems.length
  );


  useEffect(() => {
    const load = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/inventory/low-stock`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        const data = await res.json();
        setItems(data || []);
        setFilteredItems(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    if (base) load();
  }, [base]);

  // Live search by item name only
  useEffect(() => {
    if (searchQuery.trim()) {
      const results = items.filter((item) =>
        item.item.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredItems(results);
    } else {
      setFilteredItems(items);
    }
  }, [items, searchQuery]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const results = items.filter((item) =>
        item.item.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredItems(results);
      setCurrentPage(1); // 👈 reset page
    } else {
      setFilteredItems(items);
      setCurrentPage(1); // 👈 reset page
    }
  }, [items, searchQuery]);

  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );


  const openModal = (item: LowStockItem) => {
    setSelectedItem(item);
    setFormData({
      to: "",
      from: "Warehouse Admin",
      date: new Date().toISOString().split("T")[0],
      quantity: "",
      status: "Active",
    });
    setMessage(null);
    setIsModalOpen(true);
  };

  const downloadExcel = () => {
    const data = filteredItems.map((item, index) => ({
      "S.No": index + 1,
      "Item Name": item.item,
      "Current Stock": item.currentStock,
      "Minimum Required": item.minRequired,
      "Reorder Point": item.reorderPoint,
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Low Stock Items");

    XLSX.writeFile(workbook, "low_stock_items.xlsx");
  };


  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  const createPO = async () => {
    if (!selectedItem) return;
    if (!formData.to.trim()) {
      setMessage({ text: "Supplier (To) is required.", type: "error" });
      return;
    }
    if (!formData.quantity || Number(formData.quantity) < 1) {
      setMessage({ text: "Please enter a valid quantity.", type: "error" });
      return;
    }

    try {
      const role =
        typeof window !== "undefined"
          ? sessionStorage.getItem("userRole") || localStorage.getItem("userRole")
          : null;
      const userEmail =
        typeof window !== "undefined"
          ? sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail")
          : null;

      const token = sessionStorage.getItem("token") || localStorage.getItem("token");

      const res = await fetch(`${base}/purchase-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(role ? { "x-user-role": role } : {}),
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          item: selectedItem.item,
          currentStock: selectedItem.currentStock,
          minRequired: selectedItem.minRequired,
          reorderPoint: selectedItem.reorderPoint,
          to: formData.to.trim(),
          from: formData.from.trim(),
          date: formData.date,
          quantity: Number(formData.quantity),
          status: formData.status,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Failed to create Purchase Order");
      }

      setMessage({ text: "Purchase Order created successfully!", type: "success" });
      closeModal();

      setTimeout(() => {
        router.push("/admin/purchase-orders");
      }, 1500);
    } catch (err: any) {
      setMessage({ text: err.message || "Failed to create Purchase Order", type: "error" });
    }
  };

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Low Stock Alerts"
        subtitle="Items that need restocking"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="border-2 border-rose-100 bg-rose-50 p-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-lg font-semibold text-slate-900">
                Low Stock Items ({filteredItems.length})
              </p>
              <p className="text-sm text-rose-600">
                These items require immediate restocking
              </p>
            </div>

            <div className="flex gap-2 w-full sm:w-auto">
              <input
                type="text"
                placeholder="Search item name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-500 text-sm"
              />

              <button
                onClick={downloadExcel}
                className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
              >
                <Download size={16} />
                Download Excel
              </button>

            </div>
          </div>
          {/* Clear Search Button */}
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="self-start text-sm text-slate-600 underline hover:text-slate-800"
            >
              Clear search
            </button>
          )}
        </div>

        {/* Success/Error Message */}
        {message && (
          <div
            className={`mt-4 rounded-lg px-4 py-3 text-sm font-medium border ${message.type === "success"
              ? "bg-green-100 text-green-800 border-green-200"
              : "bg-red-100 text-red-800 border-red-200"
              }`}
          >
            {message.text}
            {message.type === "success" && " — Redirecting to Purchase Orders..."}
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-3 py-2 w-12">S.No</th>
                <th className="px-3 py-2">Item Name</th>
                <th className="px-3 py-2">Current Stock</th>
                <th className="px-3 py-2">Minimum Required</th>
                <th className="px-3 py-2">Reorder Point</th>
                <th className="px-3 py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100">
              {paginatedItems.map((item, idx) => (
                <tr key={`${item.item}-${idx}`} className="text-slate-800 hover:bg-rose-50/50">
                  <td className="px-3 py-3">{(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                  <td className="px-3 py-3 font-semibold">{item.item}</td>
                  <td className="px-3 py-3 text-rose-600 font-medium">{item.currentStock}</td>
                  <td className="px-3 py-3">{item.minRequired}</td>
                  <td className="px-3 py-3">{item.reorderPoint}</td>
                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => openModal(item)}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
                    >
                      Create PO
                    </button>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    {searchQuery
                      ? "No items match your search."
                      : "No low stock items at this time. All items are sufficiently stocked."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filteredItems.length > ITEMS_PER_PAGE && (

          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            {/* Showing text */}
            <div className="text-sm text-slate-700">
              Showing{" "}
              <span className="font-semibold">{startItem}</span>–
              <span className="font-semibold">{endItem}</span>{" "}
              of{" "}
              <span className="font-semibold">
                {filteredItems.length}
              </span>{" "}
              items
            </div>

            {/* Pagination controls */}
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
                      ? "bg-slate-900 text-white"
                      : "bg-white hover:bg-slate-100"
                      }`}
                  >
                    {page}
                  </button>
                ));
              })()}

              {/* Next */}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(p + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className="rounded border px-2 py-1 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}

      </Card>

      {/* Create PO Modal - unchanged */}
      {isModalOpen && selectedItem && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 px-4"
          onClick={closeModal}
        >
          {/* Centering container */}
          <div className="flex min-h-screen items-center justify-center py-8">

            {/* Modal box - Added 'relative' here */}
            <div
              className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={closeModal}
                className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="mb-5 text-xl font-bold text-slate-900">Create Purchase Order</h2>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">To (Supplier) *</label>
                    <input
                      type="text"
                      value={formData.to}
                      onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
                      placeholder="Supplier name/address"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">From (Your Company)</label>
                    <input
                      type="text"
                      value={formData.from}
                      onChange={(e) => setFormData({ ...formData, from: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
                      placeholder="e.g. Warehouse Admin"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Item Name</label>
                  <input
                    type="text"
                    value={selectedItem.item}
                    disabled
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Current Stock</label>
                    <input
                      type="number"
                      value={selectedItem.currentStock}
                      disabled
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Min Required</label>
                    <input
                      type="number"
                      value={selectedItem.minRequired}
                      disabled
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Reorder Point</label>
                    <input
                      type="number"
                      value={selectedItem.reorderPoint}
                      disabled
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-500"
                    placeholder="How many to order"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={createPO}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition"
                >
                  Create PO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
