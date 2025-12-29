"use client";

import { useEffect, useState, ChangeEvent } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { useRouter } from "next/navigation";

export default function OverstockAlertsPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const router = useRouter();

  const [items, setItems] = useState<any[]>([]);
  const [filteredItems, setFilteredItems] = useState<any[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  // Editable form fields
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [initiatedBy, setInitiatedBy] = useState("");
  const [date, setDate] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [maxLimit, setMaxLimit] = useState("");
  const [remark, setRemark] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Pre-fill initiatedBy with current user
  useEffect(() => {
    const user = typeof window !== "undefined"
      ? sessionStorage.getItem("userEmail") ||
        localStorage.getItem("userEmail") ||
        "Current User"
      : "Current User";
    setInitiatedBy(user);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${base}/inventory/overstock`, {
          headers: { "ngrok-skip-browser-warning": "true" },
        });
        if (!res.ok) throw new Error("Failed to load overstock data");
        const data = await res.json();
        setItems(data || []);
        setFilteredItems(data || []);
      } catch (err) {
        console.error(err);
        setMessage("Failed to load overstock items.");
      }
    };
    if (base) load();
  }, [base]);

  // Search filter
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredItems(items);
      return;
    }
    const query = searchQuery.toLowerCase();
    const results = items.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.location && item.location.toLowerCase().includes(query))
    );
    setFilteredItems(results);
  }, [searchQuery, items]);

  const openModal = (item: any) => {
    setSelectedItem(item);
    // Pre-fill all fields with current data
    setFromLocation(item.location || "");
    setToLocation("");
    setDate(new Date().toISOString().split("T")[0]);
    setItemName(item.name);
    setQuantity(String(item.currentStock));
    setMaxLimit(String(item.maxLimit));
    setRemark("");
    setUploadedFile(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  const handleSave = async () => {
    if (!selectedItem || !itemName || !quantity || !fromLocation) {
      setMessage("Please fill all required fields.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("name", itemName);
      formData.append("quantity", quantity);
      formData.append("fromLocation", fromLocation);
      formData.append("toLocation", toLocation);
      formData.append("initiatedBy", initiatedBy);
      formData.append("date", date);
      formData.append("maxLimit", maxLimit);
      formData.append("remark", remark);
      if (uploadedFile) {
        formData.append("attachment", uploadedFile);
      }

      const response = await fetch(`${base}/inventory/redistribute`, {
        method: "POST",
        headers: { "ngrok-skip-browser-warning": "true" },
        body: formData,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || "Redistribution failed");
      }

      const result = await response.json();
      const challanId = result.challanId || result.id || "new";

      setMessage(`"${itemName}" redistributed successfully. Challan generated.`);

      closeModal();

      router.push(`/admin/challans?highlight=${challanId}`);
    } catch (err: any) {
      setMessage(err.message || "Failed to save redistribution.");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Overstock Alerts"
        subtitle="Items exceeding optimal stock levels"
        backHref="/admin/inventory/stock-dashboard"
      />

      <Card className="border-2 border-amber-100 bg-amber-50 p-6">
        <div className="mb-6">
          <h3 className="text-xl font-bold text-slate-900">
            Overstock Items ({filteredItems.length})
          </h3>
          <p className="text-sm text-amber-700 mt-1">
            These items have stock above the maximum recommended limit
          </p>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <input
              type="text"
              placeholder="Search by item name or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-5 py-3 pl-12 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm bg-white"
            />
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 rounded-lg px-5 py-3 text-sm font-medium border ${message.includes("successfully") ? "bg-green-100 text-green-800 border-green-300" : "bg-red-100 text-red-800 border-red-300"}`}>
            {message}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b-2 border-amber-200 text-left text-slate-600 font-medium">
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Overstock Quantity</th>
                <th className="px-4 py-3">Maximum Limit</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    {searchQuery ? "No items match your search." : "No overstock items found."}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.name} className="hover:bg-amber-50/50 transition">
                    <td className="px-4 py-4 font-semibold text-slate-900">{item.name}</td>
                    <td className="px-4 py-4 font-medium text-amber-700">
                      {item.location || "Location not available"}
                    </td>
                    <td className="px-4 py-4 font-bold text-amber-800">{item.currentStock}</td>
                    <td className="px-4 py-4 text-slate-700">{item.maxLimit}</td>
                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => openModal(item)}
                        className="px-6 py-2.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 transition"
                      >
                        Redistribute
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Redistribution Modal - All fields are INPUT BOXES */}
      {isModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-white p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-slate-900 mb-8 text-center">
              Redistribute Overstock Item
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">From *</label>
                <input
                  type="text"
                  value={fromLocation}
                  onChange={(e) => setFromLocation(e.target.value)}
                  placeholder="Source location"
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">To *</label>
                <input
                  type="text"
                  value={toLocation}
                  onChange={(e) => setToLocation(e.target.value)}
                  placeholder="Destination location"
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Initiated By *</label>
                <input
                  type="text"
                  value={initiatedBy}
                  onChange={(e) => setInitiatedBy(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Overstock Quantity *</label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  min="1"
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Maximum Limit</label>
                <input
                  type="number"
                  value={maxLimit}
                  onChange={(e) => setMaxLimit(e.target.value)}
                  min="1"
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            </div>

            <div className="mt-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Remark (optional)</label>
                <textarea
                  rows={4}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Add any notes..."
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Upload Photo/Document (optional)</label>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-5 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100"
                />
                {uploadedFile && (
                  <p className="mt-2 text-sm text-green-700">✓ {uploadedFile.name} attached</p>
                )}
              </div>
            </div>

            <div className="mt-10 flex justify-end gap-4">
              <button
                onClick={closeModal}
                className="rounded-lg border border-slate-300 px-8 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="rounded-lg bg-amber-600 px-8 py-3 text-sm font-medium text-white hover:bg-amber-700 transition"
              >
                Save & Generate Challan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}