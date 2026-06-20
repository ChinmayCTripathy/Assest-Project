"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { stockInDefaultItem, stockInGuidelines } from "@/lib/mockData/inventory";
import { DateInput } from "@/app/components/DateInput";
import { useRouter } from "next/navigation";


type BatchRow = { batchNumber: string; quantity: string | number; expiryDate: string };
type StockInBaseItem = {
  name: string;
  quantity: string;
  unit: string;
  batch: string;
  expiry: string;
  minRequired: string;
  reorderPoint: string;
  maxRecommended: string;
  category: string;
  value: string;
  batches: BatchRow[];
  batchDecision: "yes" | "no" | null;
  batchPrompted: boolean;
  manualEdits: Record<string, boolean>;
};
type StockInItem = StockInBaseItem & {
  isExisting?: boolean;
  lastPromptedExpiry?: string;
  categorySelection?: string;
};

export default function StockInPage() {
  const router = useRouter();
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const generateInvoiceNumber = () => `INV-${Date.now()}`;
  const createItem = (): StockInItem => ({
    ...(stockInDefaultItem as StockInBaseItem),
    isExisting: false,
    manualEdits: {},
    batchDecision: null,
    batchPrompted: false,
    batches: [],
    lastPromptedExpiry: "",
    categorySelection: "",
  });
  const [items, setItems] = useState<StockInItem[]>([createItem()]);
  const [receipt, setReceipt] = useState({
    receiptDate: "",
    vendorName: "",
    vendorContact: "",
    invoiceNumber: generateInvoiceNumber(),
    warehouseLocation: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [batchPromptIdx, setBatchPromptIdx] = useState<number | null>(null);
  const [batchDialogIdx, setBatchDialogIdx] = useState<number | null>(null);
  const [batchRows, setBatchRows] = useState<BatchRow[]>([]);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<"add" | "submit" | null>(null);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);

  const addItem = () => setItems((prev) => [...prev, createItem()]);

  const normalizeNumberInput = (value: string) => value.replace(/[^\d]/g, "");
  const normalizeDecimalInput = (value: string) => value.replace(/[^\d.]/g, "");
  const normalizeName = (value: string) => value.trim().toLowerCase();
  const handleStockInClick = async () => {
    setMessage(null);
    setFormError(null);

    // Ensure batch confirmation
    if (!ensureBatchConfirmed("submit")) return;

    // Validate receipt
    if (!receipt.receiptDate || !receipt.vendorName || !receipt.vendorContact || !receipt.warehouseLocation) {
      setFormError("Receipt Date, Vendor Name, Vendor Contact, and Warehouse Location are required.");
      return;
    }
    if (!/^\d{10}$/.test(receipt.vendorContact)) {
      setFormError("Vendor Contact must be a 10-digit phone number.");
      return;
    }

    setSaving(true);
    try {
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
      const userRole = sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "";
      const userLevel = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel") || "";
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");

      const res = await fetch(`${base}/inventory/stock-in`, {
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
          ...receipt,
          items: items.map((i) => ({
            name: i.name,
            quantity: Number(i.quantity),
            unit: i.unit,
            batchNumber: (i as any).batch || (i as any).batchNumber,
            expiryDate: (i as any).expiry || (i as any).expiryDate,
            minRequired: Number((i as any).minRequired),
            reorderPoint: Number((i as any).reorderPoint),
            maxLimit: Number((i as any).maxRecommended),
            category: (i as any).category,
            value: Number((i as any).value),
            batches: Array.isArray(i.batches)
              ? i.batches.map((batch) => ({
                batchNumber: batch.batchNumber,
                quantity: Number(batch.quantity),
                expiryDate: batch.expiryDate,
              }))
              : [],
          })),
        }),
      });

      if (!res.ok) throw new Error("Failed to save stock in");

      setMessage("Stock in recorded successfully.");

      // Redirect to warehouse inventory page
      router.push("/admin/inventory/warehouse-inventory");
    } catch (err) {
      setMessage("Failed to record stock in");
    } finally {
      setSaving(false);
    }
  };


  const normalizeExpiry = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) return trimmed;
    const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slashMatch) {
      const [, mm, dd, yyyy] = slashMatch;
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }
    return trimmed;
  };
  const getItemBatchNumber = (item: StockInItem) => String((item as any).batch || (item as any).batchNumber || "").trim();
  const getItemExpiry = (item: StockInItem) => normalizeExpiry(String((item as any).expiry || (item as any).expiryDate || ""));
  const hasRequiredBatchDetails = (item: StockInItem) => {
    if (Array.isArray(item.batches) && item.batches.length > 0) {
      return item.batches.every(
        (batch) => String(batch.batchNumber || "").trim() && String(batch.expiryDate || "").trim()
      );
    }
    return Boolean(getItemBatchNumber(item) && getItemExpiry(item));
  };
  const addCategoryOption = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    setCategoryOptions((prev) => {
      const exists = prev.some((c) => c.toLowerCase() === cleaned.toLowerCase());
      if (exists) return prev;
      return [...prev, cleaned].sort((a, b) => a.localeCompare(b));
    });
  };
  const getCategorySelectionValue = (item: StockInItem) => {
    const current = String((item as any).category || "").trim();
    if (!current) return "";
    const match = categoryOptions.some((c) => c.toLowerCase() === current.toLowerCase());
    if (item.categorySelection === "__other__") return "__other__";
    return match ? current : "__other__";
  };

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
        if (Array.isArray(data)) {
          setCategoryOptions(data);
        }
      } catch {
        // ignore category load failures
      }
    };
    loadCategories();
  }, [base]);
  const prevExpiryRef = useRef<string[]>([]);

  const fetchItemDetails = async (name: string, idx: number) => {
    if (!name.trim()) return;
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/inventory/item?name=${encodeURIComponent(name.trim())}`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });
      if (!res.ok) {
        setItems((prev) => {
          const next = [...prev];
          next[idx] = { ...next[idx], isExisting: false };
          return next;
        });
        return;
      }
      const data = await res.json();
      if (data.category) addCategoryOption(String(data.category));
      setItems((prev) => {
        const next = [...prev];
        const manual = next[idx].manualEdits || {};
        const resolvedCategory = manual.category ? (next[idx] as any).category : data.category || (next[idx] as any).category;
        const categorySelection = resolvedCategory
          ? categoryOptions.some((c) => c.toLowerCase() === String(resolvedCategory).toLowerCase())
            ? String(resolvedCategory)
            : "__other__"
          : "";
        next[idx] = {
          ...next[idx],
          minRequired: manual.minRequired ? next[idx].minRequired : data.minRequired !== undefined ? String(data.minRequired) : next[idx].minRequired,
          reorderPoint: manual.reorderPoint ? next[idx].reorderPoint : data.reorderPoint !== undefined ? String(data.reorderPoint) : next[idx].reorderPoint,
          maxRecommended: manual.maxRecommended
            ? (next[idx] as any).maxRecommended
            : data.maxLimit !== undefined
              ? String(data.maxLimit)
              : (next[idx] as any).maxRecommended,
          category: resolvedCategory,
          categorySelection,
          unit: data.unit || next[idx].unit,
          isExisting: true,
        };
        return next;
      });
    } catch (err) {
      console.error(err);
    }
  };

  const openBatchPrompt = (idx: number, action: "add" | "submit" | null) => {
    setPendingAction(action);
    setBatchPromptIdx(idx);
  };

  const openBatchDialog = (idx: number) => {
    const item = items[idx];
    const existing = item?.batches?.length
      ? item.batches.map((batch) => ({
        batchNumber: batch.batchNumber,
        quantity: String(batch.quantity),
        expiryDate: batch.expiryDate,
      }))
      : [
        {
          batchNumber: (item as any)?.batch || (item as any)?.batchNumber || "",
          quantity: String(item?.quantity || ""),
          expiryDate: (item as any)?.expiry || (item as any)?.expiryDate || "",
        },
      ];
    setBatchRows(existing);
    setBatchError(null);
    setBatchDialogIdx(idx);
  };

  const handleExpirySelection = (idx: number, value: string) => {
    setItems((prev) => {
      const next = [...prev];
      const prevItem = next[idx];
      const normalizedValue = normalizeExpiry(value);
      const prevExpiry = normalizeExpiry(String((prevItem as any).expiry || (prevItem as any).expiryDate || ""));
      if (prevExpiry === normalizedValue) return prev;
      const nextItem = { ...prevItem, expiry: normalizedValue } as StockInItem;
      if (!normalizedValue) {
        nextItem.lastPromptedExpiry = "";
      }
      next[idx] = nextItem;
      return next;
    });
  };

  useEffect(() => {
    const currentExpiries = items.map((item) =>
      normalizeExpiry(String((item as any).expiry || (item as any).expiryDate || ""))
    );
    if (batchPromptIdx !== null || batchDialogIdx !== null) {
      prevExpiryRef.current = currentExpiries;
      return;
    }
    let promptIdx: number | null = null;
    let promptExpiry = "";
    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      const expiry = currentExpiries[idx];
      const prevExpiry = prevExpiryRef.current[idx] || "";
      if (!String(item.name || "").trim()) continue;
      if (!expiry) continue;
      if (item.batchDecision) continue;
      const lastPrompted = normalizeExpiry(String(item.lastPromptedExpiry || ""));
      if (expiry === lastPrompted) continue;
      if (!prevExpiry) {
        promptIdx = idx;
        promptExpiry = expiry;
        break;
      }
    }
    if (promptIdx !== null) {
      const pIdx = promptIdx;
      setItems((prev) => {
        const next = [...prev];
        const current = next[pIdx];
        if (!current) return next; // Safety check
        next[pIdx] = { ...current, lastPromptedExpiry: promptExpiry };
        return next;
      });
      openBatchPrompt(pIdx, null);
    }
    prevExpiryRef.current = currentExpiries;
  }, [items, batchDialogIdx, batchPromptIdx]);

  const finalizeItemNo = (idx: number, action: "add" | "submit" | null) => {
    setItems((prev) => {
      const next = [...prev];
      const current = next[idx];
      const hasBatch = String((current as any)?.batch || (current as any)?.batchNumber || "").trim() || (current as any)?.expiry;
      const batches = hasBatch
        ? [
          {
            batchNumber: String((current as any)?.batch || (current as any)?.batchNumber || "N/A").trim() || "N/A",
            quantity: Number(current?.quantity || 0) || 0,
            expiryDate: (current as any)?.expiry || (current as any)?.expiryDate || "",
          },
        ]
        : [];
      next[idx] = {
        ...current,
        batches,
        batchDecision: "no",
        batchPrompted: true,
      };
      if (action === "add") {
        next.push(createItem());
      }
      return next;
    });
    setBatchPromptIdx(null);
    setPendingAction(null);
    if (action === "submit") {
      setTimeout(() => {
        submit();
      }, 0);
    }
  };

  const handleBatchDecision = (decision: "yes" | "no") => {
    if (batchPromptIdx === null) return;
    if (decision === "no") {
      finalizeItemNo(batchPromptIdx, pendingAction);
      return;
    }
    const idx = batchPromptIdx;
    setBatchPromptIdx(null);
    setItems((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], batchPrompted: true };
      return next;
    });
    openBatchDialog(idx);
  };

  const validateBatchRows = (rows: BatchRow[], itemQty: number) => {
    const total = rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);
    if (rows.some((row) => !row.batchNumber.trim())) return "Batch number is required for all rows.";
    if (rows.some((row) => !row.expiryDate.trim())) return "Expiry date is required for all rows.";
    if (rows.some((row) => !Number.isFinite(Number(row.quantity)) || Number(row.quantity) <= 0)) {
      return "Quantity must be greater than 0 for all rows.";
    }
    if (total > itemQty) return "Total of all batches cannot exceed the item quantity entered.";
    return null;
  };

  const saveBatchRows = () => {
    if (batchDialogIdx === null) return;
    const item = items[batchDialogIdx];
    const itemQty = Number(item?.quantity) || 0;
    const error = validateBatchRows(batchRows, itemQty);
    if (error) {
      setBatchError(error);
      return;
    }
    setItems((prev) => {
      const next = [...prev];
      next[batchDialogIdx] = {
        ...next[batchDialogIdx],
        batches: batchRows.map((row) => ({
          batchNumber: row.batchNumber.trim(),
          quantity: Number(row.quantity) || 0,
          expiryDate: row.expiryDate,
        })),
        batchDecision: "yes",
        batchPrompted: true,
      };
      if (pendingAction === "add") {
        next.push(createItem());
      }
      return next;
    });
    setBatchDialogIdx(null);
    setBatchRows([]);
    setBatchError(null);
    setPendingAction(null);
    if (pendingAction === "submit") {
      setTimeout(() => {
        submit();
      }, 0);
    }
  };

  const ensureBatchConfirmed = (action: "add" | "submit") => {
    const idx = items.findIndex((item) => !item.batchDecision && String(item.name || "").trim());
    if (idx >= 0) {
      openBatchPrompt(idx, action);
      return false;
    }
    return true;
  };

  const handleAddItemClick = () => {
    const lastIdx = items.length - 1;
    const last = items[lastIdx];
    if (!String(last?.name || "").trim()) {
      addItem();
      return;
    }
    if (!hasRequiredBatchDetails(last)) {
      setFormError(`Batch Number and Expiry Date are required for Item ${lastIdx + 1}.`);
      return;
    }
    if (!ensureBatchConfirmed("add")) return;
    addItem();
  };

  const submit = async () => {
    setMessage(null);
    setFormError(null);
    if (!ensureBatchConfirmed("submit")) return;
    if (!receipt.receiptDate || !receipt.vendorName || !receipt.vendorContact || !receipt.warehouseLocation) {
      setFormError("Receipt Date, Vendor Name, Vendor Contact, and Warehouse Location are required.");
      return;
    }
    if (!/^\d{10}$/.test(receipt.vendorContact)) {
      setFormError("Vendor Contact must be a 10-digit phone number.");
      return;
    }
    const invalidItem = items.findIndex((item) => {
      const qty = Number(item.quantity);
      const value = Number(item.value);
      const minReq = Number(item.minRequired);
      const reorder = Number(item.reorderPoint);
      const maxRecommended = Number((item as any).maxRecommended);
      const category = String((item as any).category || "").trim();
      if (!String(item.name || "").trim()) return true;
      if (!item.unit) return true;
      if (!Number.isFinite(qty) || qty <= 0) return true;
      if (!Number.isFinite(value) || value <= 0) return true;
      if (!Number.isFinite(minReq) || minReq <= 0) return true;
      if (!Number.isFinite(reorder) || reorder <= 0) return true;
      if (!Number.isFinite(maxRecommended) || maxRecommended <= 0) return true;
      if (!category) return true;
      if (!hasRequiredBatchDetails(item)) return true;
      if (item.batches?.length) {
        const sum = item.batches.reduce((total, batch) => total + (Number(batch.quantity) || 0), 0);
        if (sum > qty) return true;
      }
      return false;
    });
    if (invalidItem >= 0) {
      setFormError(`Please complete all required fields for Item ${invalidItem + 1}.`);
      return;
    }
    setSaving(true);
    try {
      const userEmail = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
      const userRole = sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "";
      const userLevel = sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel") || "";
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      
      const res = await fetch(`${base}/inventory/stock-in`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(userRole ? { "x-user-role": userRole } : {}),
          ...(userLevel ? { "x-user-level": userLevel } : {}),
        },
        body: JSON.stringify({
          ...receipt,
          items: items.map((i) => ({
            name: i.name,
            quantity: Number(i.quantity),
            unit: i.unit,
            batchNumber: (i as any).batch || (i as any).batchNumber,
            expiryDate: (i as any).expiry || (i as any).expiryDate,
            minRequired: Number((i as any).minRequired),
            reorderPoint: Number((i as any).reorderPoint),
            maxLimit: Number((i as any).maxRecommended),
            category: (i as any).category,
            value: Number((i as any).value),
            batches: Array.isArray(i.batches)
              ? i.batches.map((batch) => ({
                batchNumber: batch.batchNumber,
                quantity: Number(batch.quantity),
                expiryDate: batch.expiryDate,
              }))
              : [],
          })),
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to record stock in");
      }

      setMessage("Stock in recorded successfully.");
      setItems([createItem()]);
      setReceipt({ receiptDate: "", vendorName: "", vendorContact: "", invoiceNumber: generateInvoiceNumber(), warehouseLocation: "" });
      
      setTimeout(() => {
        router.push("/admin/inventory/warehouse-inventory");
      }, 1500);
    } catch (err: any) {
      setFormError(err.message || "Failed to record stock in");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Stock In" subtitle="Record incoming inventory" backHref="/admin/inventory/stock-dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Item Details</h3>
          <div className="mt-3 space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-700">Item {idx + 1}</p>
                <div className="mt-2 grid gap-3 md:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Item Name *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Item name"
                      value={item.name}
                      onBlur={() => fetchItemDetails(item.name, idx)}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          const nextName = e.target.value;
                          const prevName = String(next[idx].name || "");
                          const changed = normalizeName(prevName) !== normalizeName(nextName);
                          next[idx] = { ...next[idx], name: nextName, isExisting: false };
                          if (changed) {
                            next[idx].manualEdits = {};
                            next[idx].batchDecision = null;
                            next[idx].batchPrompted = false;
                            next[idx].batches = [];
                            next[idx].lastPromptedExpiry = "";
                            next[idx].categorySelection = "";
                            (next[idx] as any).batch = "";
                            (next[idx] as any).expiry = "";
                            if (!nextName.trim()) {
                              (next[idx] as any).minRequired = "";
                              (next[idx] as any).reorderPoint = "";
                              (next[idx] as any).maxRecommended = "";
                              (next[idx] as any).category = "";
                            }
                          }
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Quantity *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Enter quantity"
                      inputMode="numeric"
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx].quantity = normalizeNumberInput(e.target.value);
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Unit *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Unit"
                      value={item.unit}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          next[idx].unit = e.target.value;
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Value *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Enter value"
                      inputMode="decimal"
                      value={(item as any).value}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          (next[idx] as any).value = normalizeDecimalInput(e.target.value);
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Batch Number</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Batch number"
                      inputMode="numeric"
                      value={(item as any).batch || (item as any).batchNumber || ""}
                      onChange={(e) => {
                        const value = normalizeNumberInput(e.target.value);
                        let shouldPrompt = false;
                        setItems((prev) => {
                          const next = [...prev];
                          const nextItem = { ...next[idx], batch: value } as StockInItem;
                          const batchNumber = String(value || "").trim();
                          const expiryDate = String((nextItem as any).expiry || (nextItem as any).expiryDate || "").trim();
                          if (
                            batchPromptIdx === null &&
                            batchDialogIdx === null &&
                            !nextItem.batchDecision &&
                            !nextItem.batchPrompted &&
                            String(nextItem.name || "").trim() &&
                            batchNumber &&
                            expiryDate
                          ) {
                            nextItem.batchPrompted = true;
                            shouldPrompt = true;
                          }
                          next[idx] = nextItem;
                          return next;
                        });
                        if (shouldPrompt) openBatchPrompt(idx, null);
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Expiry Date</label>
                    <div className="mt-1">
                      <DateInput
                        value={(item as any).expiry || (item as any).expiryDate || ""}
                        onChange={(e) => handleExpirySelection(idx, e.target.value)}
                        onInput={(e) => handleExpirySelection(idx, e.currentTarget.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Minimum Required Qty *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Minimum required"
                      inputMode="numeric"
                      value={(item as any).minRequired ?? ""}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          (next[idx] as any).minRequired = normalizeNumberInput(e.target.value);
                          next[idx].manualEdits = { ...(next[idx].manualEdits || {}), minRequired: true };
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Reorder Point *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Reorder point"
                      inputMode="numeric"
                      value={(item as any).reorderPoint ?? ""}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          (next[idx] as any).reorderPoint = normalizeNumberInput(e.target.value);
                          next[idx].manualEdits = { ...(next[idx].manualEdits || {}), reorderPoint: true };
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Max Recommended Qty *</label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Max recommended"
                      inputMode="numeric"
                      value={(item as any).maxRecommended ?? ""}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          (next[idx] as any).maxRecommended = normalizeNumberInput(e.target.value);
                          next[idx].manualEdits = { ...(next[idx].manualEdits || {}), maxRecommended: true };
                          return next;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Category *</label>
                    <select
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={getCategorySelectionValue(item)}
                      onChange={(e) =>
                        setItems((prev) => {
                          const next = [...prev];
                          const value = e.target.value;
                          if (value === "__other__") {
                            next[idx].categorySelection = "__other__";
                          } else {
                            (next[idx] as any).category = value;
                            next[idx].categorySelection = value;
                            next[idx].manualEdits = { ...(next[idx].manualEdits || {}), category: true };
                          }
                          if (!value) {
                            next[idx].categorySelection = "";
                            (next[idx] as any).category = "";
                          }
                          return next;
                        })
                      }
                    >
                      <option value="">Select Category</option>
                      {categoryOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                      <option value="__other__">Other</option>
                    </select>
                    {getCategorySelectionValue(item) === "__other__" && (
                      <input
                        className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        placeholder="Enter category"
                        value={(item as any).category ?? ""}
                        onChange={(e) =>
                          setItems((prev) => {
                            const next = [...prev];
                            (next[idx] as any).category = e.target.value;
                            next[idx].categorySelection = "__other__";
                            next[idx].manualEdits = { ...(next[idx].manualEdits || {}), category: true };
                            return next;
                          })
                        }
                        onBlur={(e) => addCategoryOption(e.target.value)}
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Add Item</h4>
            <button onClick={handleAddItemClick} className="rounded-lg border border-slate-200 px-3 py-1 text-sm font-semibold text-slate-700">
              + Add Item
            </button>
          </div>

          <h3 className="mt-6 text-lg font-semibold text-slate-900">Receipt Information</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[
              { label: "Receipt Date *", key: "receiptDate", placeholder: "mm/dd/yyyy" },
              { label: "Vendor Name *", key: "vendorName", placeholder: "Enter" },
              { label: "Vendor Contact *", key: "vendorContact", placeholder: "Enter" },
              { label: "Invoice Number", key: "invoiceNumber", placeholder: "Enter" },
              { label: "Warehouse Location *", key: "warehouseLocation", placeholder: "Enter" },
            ].map((field) => (
              <div key={field.key}>
                <label className="text-sm font-semibold text-slate-800">{field.label}</label>
                {field.key === "receiptDate" ? (
                  <div className="mt-1">
                    <DateInput
                      placeholder={field.placeholder}
                      value={(receipt as any)[field.key]}
                      onChange={(e) => setReceipt((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  </div>
                ) : field.key === "vendorContact" ? (
                  <div className="mt-1 flex w-full items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <span className="mr-2 text-slate-500">+91</span>
                    <input
                      className="w-full border-none bg-transparent text-sm outline-none"
                      placeholder="10-digit number"
                      inputMode="numeric"
                      maxLength={10}
                      value={(receipt as any)[field.key]}
                      onChange={(e) =>
                        setReceipt((prev) => ({ ...prev, [field.key]: normalizeNumberInput(e.target.value).slice(0, 10) }))
                      }
                    />
                  </div>
                ) : (
                  <input
                    className={`mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm ${
                      field.key === "invoiceNumber" ? "bg-slate-50 text-slate-500 font-mono" : ""
                    }`}
                    placeholder={field.placeholder}
                    value={(receipt as any)[field.key]}
                    readOnly={field.key === "invoiceNumber"}
                    onChange={(e) => setReceipt((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Stock In button at bottom right */}
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Form Actions</h3>
            <div className="mt-3 space-y-2">
              <button
                onClick={submit}
                disabled={saving}
                className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Record Stock In"}
              </button>
              <button
                onClick={() => {
                  // Reset all form fields
                  setReceipt({
                    receiptDate: "",
                    vendorName: "",
                    vendorContact: "",
                    invoiceNumber: generateInvoiceNumber(),
                    warehouseLocation: "",
                  });
                  setItems([createItem()]); // Reset items to single default item
                  setFormError(null);
                  setMessage(null);
                  setBatchDialogIdx(null);
                  setBatchPromptIdx(null);
                  setBatchRows([]);
                  setBatchError(null);
                }}
                className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Clear
              </button>
              {formError && <p className="text-xs text-rose-600">{formError}</p>}
              {message && <p className="text-xs text-slate-600">{message}</p>}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Guidelines</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {stockInGuidelines.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      {batchPromptIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <Card className="w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-slate-900">More batches for this item?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are there more batches of the same item ({items[batchPromptIdx]?.name || "Unnamed Item"})?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => handleBatchDecision("yes")}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
              >
                Yes
              </button>
              <button
                onClick={() => handleBatchDecision("no")}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                No
              </button>
            </div>
          </Card>
        </div>
      )}
      {batchDialogIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <Card className="w-full max-w-2xl p-6">
            {/* --- CALCULATION LOGIC START --- */}
            {(() => {
              const currentItem = items[batchDialogIdx];
              const totalRequired = Number(currentItem?.quantity) || 0;

              // Sum up all quantities currently in the batch rows
              const currentAllocated = batchRows.reduce(
                (sum, row) => sum + (Number(row.quantity) || 0),
                0
              );

              // Calculate remaining
              const remaining = totalRequired - currentAllocated;
              const isOverLimit = remaining < 0;

              return (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-full">
                      <h3 className="text-lg font-semibold text-slate-900">
                        Add more batches
                      </h3>
                      <p className="text-sm text-slate-600 mb-3">
                        Item: {currentItem?.name || "Unnamed Item"}
                      </p>

                      {/* --- EDITABLE STATUS BAR --- */}
                      <div className="flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 p-3 border border-slate-100">

                        {/* Total Required Input (Currently Commented Out) */}
                        {/* <div className="flex items-center gap-2"> ... </div> */}

                        {/* --- REMOVED THE DIVIDER LINE HERE --- */}

                        <div
                          className={`text-sm ${isOverLimit
                            ? "font-bold text-rose-600"
                            : "text-emerald-600 font-medium"
                            }`}
                        >
                          Total Quantity: {currentAllocated}
                        </div>

                        <div className="h-6 w-px bg-slate-300 hidden sm:block"></div>

                        <div
                          className={`text-sm font-bold ${isOverLimit ? "text-rose-600" : "text-blue-600"
                            }`}
                        >
                          {isOverLimit
                            ? `Exceeded by: ${Math.abs(remaining)}`
                            : `Remaining: ${remaining}`}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {batchRows.map((row, rowIdx) => (
                      <div key={rowIdx} className="grid gap-3 md:grid-cols-3">
                        <div>
                          <label className="text-xs font-semibold text-slate-700">
                            Batch Number
                          </label>
                          <input
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            inputMode="numeric"
                            value={row.batchNumber}
                            onChange={(e) =>
                              setBatchRows((prev) => {
                                const next = [...prev];
                                next[rowIdx] = {
                                  ...next[rowIdx],
                                  batchNumber: normalizeNumberInput(e.target.value),
                                };
                                return next;
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-700">
                            Quantity
                          </label>
                          <input
                            className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${isOverLimit
                              ? "border-rose-300 bg-rose-50 focus:border-rose-500 focus:ring-rose-500"
                              : "border-slate-200"
                              }`}
                            inputMode="numeric"
                            value={row.quantity}
                            onChange={(e) =>
                              setBatchRows((prev) => {
                                const next = [...prev];
                                next[rowIdx] = {
                                  ...next[rowIdx],
                                  quantity: normalizeNumberInput(e.target.value),
                                };
                                return next;
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-700">
                            Expiry Date
                          </label>
                          <div className="mt-1">
                            <DateInput
                              value={row.expiryDate}
                              onChange={(e) =>
                                setBatchRows((prev) => {
                                  const next = [...prev];
                                  next[rowIdx] = {
                                    ...next[rowIdx],
                                    expiryDate: e.target.value,
                                  };
                                  return next;
                                })
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      onClick={() => {
                        setBatchRows((prev) => [
                          ...prev,
                          { batchNumber: "", quantity: "", expiryDate: "" },
                        ]);
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      + Add Another Batch
                    </button>

                    {isOverLimit && (
                      <p className="text-sm font-medium text-rose-600">
                        ⚠️ Total allocated ({currentAllocated}) exceeds Required (
                        {totalRequired}). Please update the Total Required or reduce
                        batch quantities.
                      </p>
                    )}

                    {batchError && (
                      <p className="text-sm text-rose-600">{batchError}</p>
                    )}
                  </div>

                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      onClick={saveBatchRows}
                      disabled={isOverLimit}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition ${isOverLimit
                        ? "cursor-not-allowed bg-slate-300"
                        : "bg-emerald-600 hover:bg-emerald-700"
                        }`}
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setBatchDialogIdx(null);
                        setBatchRows([]);
                        setBatchError(null);
                        setPendingAction(null);
                      }}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              );
            })()}
          </Card>
        </div>
      )}
    </div>
  );
}
