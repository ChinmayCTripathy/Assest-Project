"use client";

import { useState, useEffect, useMemo } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockOutGuidelines } from "@/lib/mockData/inventory";
import { DateInput } from "@/app/components/DateInput";
import { Trash2, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

const customStockOutDefaultItem = {
  name: "",
  location: "",
  batchNumber: "",
  available: 0,
  quantity: "",
  remarks: "",
  unit: ""
};

export default function StockOutPage() {
  const router = useRouter();
  const [allInventory, setAllInventory] = useState<any[]>([]);
  const [items, setItems] = useState([{ ...customStockOutDefaultItem }]);
  const [errorIdx, setErrorIdx] = useState<number | null>(null);
  
  const generateRequestNumber = () => `REQ-${Date.now()}`;
  const [issueInfo, setIssueInfo] = useState({ 
    issueDate: "", 
    issuedToLocation: "", 
    customLocation: "",
    issuedToDepartment: "", 
    requestedBy: "", 
    requestNumber: generateRequestNumber() 
  });
  
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadingInventory, setLoadingInventory] = useState(true);

  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };
  const base = normalizeBase();

  // Load complete warehouse inventory on mount
  useEffect(() => {
    const loadInventoryList = async () => {
      try {
        setLoadingInventory(true);
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/inventory/warehouse`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          }
        });
        if (res.ok) {
          const data = await res.json();
          setAllInventory(data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingInventory(false);
      }
    };
    loadInventoryList();
  }, [base]);

  // Extract unique item names
  const uniqueItemNames = useMemo(() => {
    return Array.from(new Set(allInventory.map((i) => i.name))).sort();
  }, [allInventory]);

  // Extract unique existing locations to offer as destination targets
  const uniqueWarehouseLocations = useMemo(() => {
    return Array.from(new Set(allInventory.map((i) => i.location))).filter(Boolean).sort();
  }, [allInventory]);

  const addItem = () => setItems((prev) => [...prev, { ...customStockOutDefaultItem }]);
  
  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    if (errorIdx === idx) {
      setErrorIdx(null);
    } else if (errorIdx !== null && errorIdx > idx) {
      setErrorIdx(errorIdx - 1);
    }
  };

  const handleItemNameChange = (name: string, idx: number) => {
    setItems((prev) => {
      const next = [...prev];
      const match = allInventory.find((i) => i.name === name);
      next[idx] = {
        ...customStockOutDefaultItem,
        name,
        unit: match?.unit || "",
      };
      return next;
    });
  };

  const handleLocationChange = (location: string, idx: number) => {
    setItems((prev) => {
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        location,
        batchNumber: "",
        available: 0,
        quantity: "",
      };
      return next;
    });
  };

  const handleBatchChange = (batchNumber: string, idx: number) => {
    setItems((prev) => {
      const next = [...prev];
      const record = allInventory.find(
        (i) => i.name === next[idx].name && i.location === next[idx].location
      );
      const batch = record?.batches?.find((b: any) => String(b.batchNumber) === String(batchNumber));
      next[idx] = {
        ...next[idx],
        batchNumber,
        available: batch ? Number(batch.quantity) : 0,
        quantity: "",
      };
      return next;
    });
  };

  const normalizeNumberInput = (value: string) => value.replace(/[^\d]/g, "");

  const handleQuantityChange = (quantity: string, idx: number) => {
    setItems((prev) => {
      const next = [...prev];
      const numeric = normalizeNumberInput(quantity);
      next[idx].quantity = numeric;
      return next;
    });
  };

  const handleRemarksChange = (remarks: string, idx: number) => {
    setItems((prev) => {
      const next = [...prev];
      next[idx].remarks = remarks;
      return next;
    });
  };

  const validate = async () => {
    setFormError(null);
    setMessage(null);
    
    const destLocation = issueInfo.issuedToLocation === "custom" ? issueInfo.customLocation : issueInfo.issuedToLocation;
    const missingInfo = !issueInfo.issueDate || !destLocation || !issueInfo.requestedBy;
    if (missingInfo) {
      setFormError("Issue Date, Destination Location, and Requested By are required.");
      return;
    }

    // Check each item
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      if (!item.name) {
        setErrorIdx(idx);
        setFormError(`Please select Item Name for Item ${idx + 1}.`);
        return;
      }
      if (!item.location) {
        setErrorIdx(idx);
        setFormError(`Please select Location for Item ${idx + 1}.`);
        return;
      }
      if (!item.batchNumber) {
        setErrorIdx(idx);
        setFormError(`Please select Batch Number for Item ${idx + 1}.`);
        return;
      }
      const qty = Number(item.quantity);
      if (!item.quantity || isNaN(qty) || qty <= 0) {
        setErrorIdx(idx);
        setFormError(`Please enter a valid quantity for Item ${idx + 1}.`);
        return;
      }
      if (qty > item.available) {
        setErrorIdx(idx);
        setFormError(`Issue quantity for Item ${idx + 1} exceeds available batch quantity (${item.available}).`);
        return;
      }
    }

    setErrorIdx(null);
    setSaving(true);

    try {
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
      const userRole = sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "";
      const userLevel = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel") || "";
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");

      // Build items payload mapping to records in DB
      const submitItems = items.map((i) => {
        const record = allInventory.find(
          (inv) => inv.name === i.name && inv.location === i.location
        );
        return {
          id: record?.id, // Unique item-location ID in DB
          name: i.name,
          quantity: Number(i.quantity),
          batchNumber: i.batchNumber,
          location: i.location,
          remarks: i.remarks
        };
      });

      const res = await fetch(`${base}/inventory/stock-out`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(userRole ? { "x-user-role": userRole } : {}),
          ...(userLevel ? { "x-user-level": userLevel } : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          issueDate: issueInfo.issueDate,
          requestedBy: issueInfo.requestedBy,
          requestNumber: issueInfo.requestNumber,
          toLocation: destLocation,
          issuedTo: issueInfo.issuedToDepartment ? `${destLocation} - ${issueInfo.issuedToDepartment}` : destLocation,
          items: submitItems
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to save stock out");
      }

      setMessage("Stock out recorded successfully.");
      setItems([{ ...customStockOutDefaultItem }]);
      setIssueInfo({ 
        issueDate: "", 
        issuedToLocation: "", 
        customLocation: "",
        issuedToDepartment: "", 
        requestedBy: "", 
        requestNumber: generateRequestNumber() 
      });

      // Redirect to Warehouse Inventory page on success
      setTimeout(() => {
        router.push("/admin/inventory/warehouse-inventory");
      }, 1000);

    } catch (err: any) {
      setFormError(err.message || "Failed to record stock out");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Stock Out" subtitle="Record outgoing inventory" backHref="/admin/inventory/stock-dashboard" />
      
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">Items to Issue</h4>
                <p className="text-xs text-slate-500">Select items, locations, and batches to deduct from stock</p>
              </div>
              <button 
                onClick={addItem} 
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors shadow-sm"
              >
                + Add Item
              </button>
            </div>

            {loadingInventory ? (
              <div className="mt-6 flex flex-col items-center justify-center py-10 text-slate-500">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600 mb-2"></div>
                <span className="text-sm">Loading inventory dataset...</span>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {items.map((item, idx) => {
                  // Fetch matching location lists for name
                  const availableLocs = allInventory.filter((inv) => inv.name === item.name);
                  
                  // Fetch batches list for name + location
                  const activeRecord = allInventory.find(
                    (inv) => inv.name === item.name && inv.location === item.location
                  );
                  const availableBatches = activeRecord?.batches || [];

                  const qtyValue = Number(item.quantity) || 0;
                  const isQtyInvalid = qtyValue > item.available;

                  return (
                    <div 
                      key={idx} 
                      className={`relative rounded-xl border p-4 transition-all ${
                        errorIdx === idx 
                          ? "border-rose-300 bg-rose-50/30" 
                          : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                      }`}
                    >
                      {items.length > 1 && (
                        <button
                          onClick={() => removeItem(idx)}
                          className="absolute right-3 top-3 rounded-md p-1.5 text-slate-400 hover:bg-slate-200/50 hover:text-rose-600 transition"
                          title="Remove Item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}

                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Item {idx + 1}</p>
                      
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {/* Item Name dropdown */}
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Select Item *</label>
                          <select
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                            value={item.name}
                            onChange={(e) => handleItemNameChange(e.target.value, idx)}
                          >
                            <option value="">-- Choose Item --</option>
                            {uniqueItemNames.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Location dropdown */}
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Select Location *</label>
                          <select
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none disabled:bg-slate-100 disabled:text-slate-400"
                            value={item.location}
                            disabled={!item.name}
                            onChange={(e) => handleLocationChange(e.target.value, idx)}
                          >
                            <option value="">-- Choose Location --</option>
                            {availableLocs.map((inv) => (
                              <option key={inv.id} value={inv.location}>
                                {inv.location} (Stock: {inv.quantity} {inv.unit})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Batch Number dropdown */}
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Select Batch *</label>
                          <select
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none disabled:bg-slate-100 disabled:text-slate-400"
                            value={item.batchNumber}
                            disabled={!item.location}
                            onChange={(e) => handleBatchChange(e.target.value, idx)}
                          >
                            <option value="">-- Choose Batch --</option>
                            {availableBatches.map((b: any) => (
                              <option key={b.batchNumber} value={b.batchNumber}>
                                Batch {b.batchNumber} (Stock: {b.quantity} {item.unit || "units"}){b.expiryDate ? ` - Exp: ${b.expiryDate}` : ""}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Issue Quantity */}
                        <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Issue Quantity *</label>
                          <div className="flex items-center gap-2">
                            <input
                              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 ${
                                isQtyInvalid 
                                  ? "border-rose-400 focus:border-rose-500" 
                                  : "border-slate-200 focus:border-blue-500"
                              } disabled:bg-slate-100 disabled:text-slate-400`}
                              placeholder={item.batchNumber ? `Max ${item.available}` : "Enter qty"}
                              inputMode="numeric"
                              disabled={!item.batchNumber}
                              value={item.quantity}
                              onChange={(e) => handleQuantityChange(e.target.value, idx)}
                            />
                            {item.unit && (
                              <span className="text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2">
                                {item.unit}
                              </span>
                            )}
                          </div>
                          {item.batchNumber && (
                            <div className="flex items-center justify-between text-xs mt-0.5">
                              <span className="text-slate-500">Available: {item.available} {item.unit}</span>
                              {isQtyInvalid && (
                                <span className="text-rose-600 font-medium flex items-center gap-0.5">
                                  <AlertCircle className="h-3 w-3" /> Exceeds stock
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Remarks */}
                        <div className="sm:col-span-2 flex flex-col gap-1">
                          <label className="text-xs font-bold text-slate-700">Remarks / Purpose</label>
                          <textarea
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                            rows={1}
                            placeholder="Add any specific comments or purpose"
                            value={item.remarks}
                            onChange={(e) => handleRemarksChange(e.target.value, idx)}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">Issue Information</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Issue Date *</label>
                <div className="mt-1">
                  <DateInput
                    placeholder="mm/dd/yyyy"
                    value={issueInfo.issueDate}
                    onChange={(e) => setIssueInfo((prev) => ({ ...prev, issueDate: e.target.value }))}
                  />
                </div>
              </div>
              
              <div>
                <label className="text-xs font-bold text-slate-700">Issued To (Location) *</label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={issueInfo.issuedToLocation}
                  onChange={(e) => setIssueInfo((prev) => ({ ...prev, issuedToLocation: e.target.value, customLocation: "" }))}
                >
                  <option value="">-- Select Destination Location --</option>
                  {uniqueWarehouseLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                  <option value="custom">-- Custom Location --</option>
                </select>
              </div>

              {issueInfo.issuedToLocation === "custom" && (
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700">Custom Destination Location *</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                    placeholder="Enter custom warehouse or facility name"
                    value={issueInfo.customLocation}
                    onChange={(e) => setIssueInfo((prev) => ({ ...prev, customLocation: e.target.value }))}
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700">Issued To (Department)</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  placeholder="e.g. Emergency Ward, Pathology"
                  value={issueInfo.issuedToDepartment}
                  onChange={(e) => setIssueInfo((prev) => ({ ...prev, issuedToDepartment: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Requested By *</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  placeholder="e.g. Dr. A. K. Sahu"
                  value={issueInfo.requestedBy}
                  onChange={(e) => setIssueInfo((prev) => ({ ...prev, requestedBy: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Request Number</label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-slate-50 text-slate-500 font-mono"
                  value={issueInfo.requestNumber}
                  readOnly
                />
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Form Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                onClick={validate}
                disabled={saving || loadingInventory}
                className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition"
              >
                {saving ? "Saving..." : "Record Stock Out"}
              </button>
              
              <button
                onClick={() => {
                  setItems([{ ...customStockOutDefaultItem }]);
                  setIssueInfo({
                    issueDate: "",
                    issuedToLocation: "",
                    customLocation: "",
                    issuedToDepartment: "",
                    requestedBy: "",
                    requestNumber: generateRequestNumber(),
                  });
                  setFormError(null);
                  setMessage(null);
                  setErrorIdx(null);
                }}
                disabled={saving}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Clear Form
              </button>
              
              {formError && (
                <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-rose-50 border border-rose-100 p-2.5 text-xs text-rose-600">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}
              
              {message && (
                <div className="mt-2 rounded-lg bg-green-50 border border-green-100 p-2.5 text-xs text-green-700">
                  {message}
                </div>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Guidelines</h3>
            <ul className="mt-3 list-disc space-y-2 pl-4 text-xs text-slate-500">
              {stockOutGuidelines.map((g) => (
                <li key={g}>{g}</li>
              ))}
              <li>Make sure quantity does not exceed the batch's available stock.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
