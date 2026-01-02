"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Camera, CameraOff, AlertCircle } from "lucide-react";

const Scanner = dynamic(
  () => import("@yudiel/react-qr-scanner").then((mod) => mod.Scanner),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-2xl bg-slate-100">
        <p className="text-slate-500">Loading scanner...</p>
      </div>
    ),
  }
);

export default function AddAssetPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    assetId: "",
    name: "",
    type: "",
    category: "",
    location: "",
    status: "Active",
    value: "",
    quantity: "",
    serialNumber: "", // New field (optional)
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanFeedback, setScanFeedback] = useState<string[]>([]); // Shows what was scanned

  const [userMeta] = useState(() => {
    if (typeof window === "undefined")
      return { level: "state", district: "", block: "", email: "" };
    return {
      level:
        (sessionStorage.getItem("userLevel") ||
          localStorage.getItem("userLevel")) ||
        "state",
      district:
        sessionStorage.getItem("userDistrict") ||
        localStorage.getItem("userDistrict") ||
        "",
      block:
        sessionStorage.getItem("userBlock") ||
        localStorage.getItem("userBlock") ||
        "",
      email:
        sessionStorage.getItem("userEmail") ||
        localStorage.getItem("userEmail") ||
        "",
    };
  });

  const [assignDistrict, setAssignDistrict] = useState("");
  const [assignBlock, setAssignBlock] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);

  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };
  const backendBase = normalizeBase();

  // Metadata State
  const [metadata, setMetadata] = useState<{ types: Record<string, string[]>; districts: Record<string, string[]> } | null>(null);
  const [isCustomType, setIsCustomType] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  // Fetch Metadata
  useState(() => {
    if (typeof window !== "undefined") {
      fetch(`${backendBase}/assets/metadata`)
        .then((res) => res.json())
        .then((data) => setMetadata(data))
        .catch((err) => console.error("Failed to load metadata", err));
    }
  });

  const districts = metadata ? Object.keys(metadata.districts) : [];
  const blocksByDistrict = metadata ? metadata.districts : {};

  // Handling Type Change
  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "Others") {
      setIsCustomType(true);
      setForm((prev) => ({ ...prev, type: "", category: "" }));
      setIsCustomCategory(true); // If Type is Others, Category effectively becomes custom/others flow
    } else {
      setIsCustomType(false);
      setIsCustomCategory(false);
      setForm((prev) => ({ ...prev, type: val, category: "" }));
    }
  };

  // Handling Category Change
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "Others") {
      setIsCustomCategory(true);
      setForm((prev) => ({ ...prev, category: "" }));
    } else {
      setIsCustomCategory(false);
      setForm((prev) => ({ ...prev, category: val }));
    }
  };

  const effectiveDistrict =
    userMeta.level === "state" ? assignDistrict : userMeta.district;
  const effectiveBlock =
    userMeta.level === "block" ? userMeta.block : assignBlock;
  const derivedLevel = effectiveBlock
    ? "block"
    : effectiveDistrict
      ? "district"
      : "state";

  // Enhanced scanner: parses multiple fields from QR (JSON or text)
  const handleScan = useCallback((detectedCodes: any[]) => {
    if (detectedCodes && detectedCodes.length > 0) {
      const rawText = detectedCodes[0].rawValue.trim();
      let scannedData: Partial<typeof form> = {};
      const feedback: string[] = [];

      try {
        // Try parsing as JSON first
        const json = JSON.parse(rawText);

        // Map JSON keys to Form Data
        if (json.assetId || json.id || json.tag || json.tagNumber || json.asset_id || json.asset_tag) {
          scannedData.assetId = json.assetId || json.id || json.tag || json.tagNumber || json.asset_id || json.asset_tag;
          feedback.push(`Asset ID: ${scannedData.assetId}`);
        }
        if (json.name || json.assetName || json.itemName) {
          scannedData.name = json.name || json.assetName || json.itemName;
          feedback.push(`Name: ${scannedData.name}`);
        }
        if (json.type || json.assetType) {
          scannedData.type = json.type || json.assetType;
          feedback.push(`Type: ${scannedData.type}`);
        }
        if (json.category) {
          scannedData.category = json.category;
          feedback.push(`Category: ${scannedData.category}`);
        }
        if (json.location) {
          scannedData.location = json.location;
          feedback.push(`Location: ${scannedData.location}`);
        }
        // Quantity handling
        const q = Number(json.quantity || json.qty);
        if (!isNaN(q) && q > 0) {
          scannedData.quantity = String(q);
          feedback.push(`Qty: ${q}`);
        } else {
          scannedData.quantity = "1";
        }

        if (json.valuePerUnit || json.unitValue || json.value) {
          scannedData.value = String(json.valuePerUnit || json.unitValue || json.value);
          feedback.push(`Value: ${scannedData.value}`);
        }

        // Handle metadata-dependent fields if possible (Type/Category logic handles strings fine)
        if (json.department || json.dept) {
          // Optional: could map department if we had a field for it, but currently form doesn't show it explicitly 
          // as top-level unless we treat it as location info or custom field. 
          // For now, ignoring as user requested mapping but form lacks 'department'.
        }

      } catch (e) {
        // Not JSON - Fallback to existing Multi-line / Barcode Logic
        const lines = rawText.split("\n");

        lines.forEach((line: string) => {
          const trimmed = line.trim();
          const colonIndex = trimmed.indexOf(":");

          if (colonIndex === -1) {
            // Fallback: if no colon, assume it's just Asset ID
            if (!scannedData.assetId) {
              scannedData.assetId = trimmed;
              scannedData.quantity = "1"; // Auto-set Quantity as 1 for simple barcodes
              feedback.push(`Asset ID: ${trimmed}`);
            }
            return;
          }

          const key = trimmed.substring(0, colonIndex).trim().toLowerCase();
          const value = trimmed.substring(colonIndex + 1).trim();

          if (key === "id" || key === "asset id" || key === "tag") {
            scannedData.assetId = value;
            scannedData.quantity = "1";
            feedback.push(`Asset ID: ${value}`);
          } else if (key.includes("name") || key.includes("description")) {
            scannedData.name = value;
            feedback.push(`Name: ${value}`);
          } else if (key.includes("serial")) {
            scannedData.serialNumber = value;
            feedback.push(`Serial: ${value}`);
          } else if (key.includes("location")) {
            scannedData.location = value;
            feedback.push(`Location: ${value}`);
          } else if (key.includes("status")) {
            scannedData.status = value;
            feedback.push(`Status: ${value}`);
          }
        });
      }

      // Apply scanned data
      if (Object.keys(scannedData).length > 0) {
        setForm((prev) => ({ ...prev, ...scannedData }));
        setScanFeedback(feedback.length > 0 ? feedback : ["Scanned successfully"]);
        setShowScanner(false);
        setScannerError(null);
        setTimeout(() => setScanFeedback([]), 5000);
      }
    }
  }, []); // Stable callback

  const handleScannerError = (err: any) => {
    const msg = err?.message || "Unknown camera error";
    if (msg.includes("Permission denied") || msg.includes("denied")) {
      setScannerError(
        "Camera access denied. Please allow camera permission in your browser settings and refresh."
      );
    } else if (msg.includes("not found")) {
      setScannerError("No camera detected on this device.");
    } else {
      setScannerError(msg);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim() || !form.type.trim() || !form.category.trim() || !form.location.trim()) {
      setError("Asset Name, Type, Category, and Location are required.");
      return;
    }
    if (!form.value.trim()) {
      setError("Asset Value is required.");
      return;
    }

    const qty = Number(form.quantity);
    if (!form.quantity || isNaN(qty) || qty <= 0) {
      setError("Please enter a valid quantity (minimum 1).");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`${backendBase}/assets/admin-list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(userMeta.email ? { "x-user-email": userMeta.email } : {}),
          ...(userMeta.level ? { "x-user-level": userMeta.level } : {}),
          ...(userMeta.district ? { "x-user-district": userMeta.district } : {}),
          ...(userMeta.block ? { "x-user-block": userMeta.block } : {}),
        },
        body: JSON.stringify({
          ...form,
          quantity: qty,
          id: form.assetId || undefined,
          serialNumber: form.serialNumber || undefined,
          level: derivedLevel,
          district: effectiveDistrict || undefined,
          block: effectiveBlock || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add asset");
      }

      router.push("/admin/asset-list");
    } catch (err: any) {
      setError(err.message || "Failed to add asset");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Add New Asset"
        subtitle="Register a new asset in the system"
        backHref="/admin/asset-list"
      />

      {/* Scan Success Feedback Toast */}
      {scanFeedback.length > 0 && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-pulse">
          <div className="bg-green-600 text-white px-6 py-4 rounded-lg shadow-xl flex flex-col items-center gap-2">
            <span className="font-semibold">Scan Successful!</span>
            {scanFeedback.map((item, i) => (
              <span key={i} className="text-sm">{item}</span>
            ))}
          </div>
        </div>
      )}

      <Card className="p-4 md:p-6">
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Asset ID + Scan Button */}
            <div className="md:col-span-2 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[240px]">
                <label className="text-sm font-semibold text-slate-800">
                  Asset ID / Tag Number (optional)
                </label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                  placeholder="Scan or enter Asset ID"
                  value={form.assetId}
                  onChange={(e) => setForm({ ...form, assetId: e.target.value })}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowScanner(true);
                  setScannerError(null);
                  setScanFeedback([]);
                }}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#00133c] hover:bg-slate-50 flex items-center gap-2 transition"
              >
                <Camera className="h-4 w-4" />
                Scan QR / Barcode
              </button>
            </div>

            {/* Asset Name - auto-filled from scan */}
            <div>
              <label className="text-sm font-semibold text-slate-800">
                Name / Description *
              </label>
              <input
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                placeholder="Enter Asset Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            {/* Location - auto-filled from scan */}
            <div>
              <label className="text-sm font-semibold text-slate-800">
                Location *
              </label>
              <input
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                placeholder="Enter Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            {/* Dynamic Asset Type */}
            <div>
              <label className="text-sm font-semibold text-slate-800">Asset Type *</label>
              {!isCustomType ? (
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  value={form.type}
                  onChange={handleTypeChange}
                >
                  <option value="">Select Type</option>
                  {metadata &&
                    Object.keys(metadata.types).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  <option value="Others">Others</option>
                </select>
              ) : (
                <div className="flex gap-2">
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#00133c]"
                    placeholder="Enter Custom Type"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomType(false);
                      setIsCustomCategory(false);
                      setForm({ ...form, type: "", category: "" });
                    }}
                    className="mt-1 px-3 text-xs text-slate-500 hover:text-slate-800 underline"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Category - Dependent on Type */}
            <div>
              <label className="text-sm font-semibold text-slate-800">Category *</label>
              {!isCustomCategory && !isCustomType ? (
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                  value={form.category}
                  onChange={handleCategoryChange}
                  disabled={!form.type}
                >
                  <option value="">Select Category</option>
                  {form.type &&
                    metadata?.types[form.type]?.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  <option value="Others">Others</option>
                </select>
              ) : (
                <div className="flex gap-2">
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#00133c]"
                    placeholder="Enter Custom Category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                  {!isCustomType && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomCategory(false);
                        setForm({ ...form, category: "" });
                      }}
                      className="mt-1 px-3 text-xs text-slate-500 hover:text-slate-800 underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-800">Value per Unit *</label>
              <input
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                placeholder="Enter Value"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-800">Quantity *</label>
              <input
                required
                type="number"
                min="1"
                step="1"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                placeholder="Enter Quantity"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-800">Total Value</label>
              <input
                disabled
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500"
                value={(() => {
                  const val = parseFloat(form.value.replace(/[^0-9.]/g, "") || "0");
                  const qty = parseFloat(form.quantity || "0");
                  const total = val * qty;
                  return total > 0 ? `₹${total}` : "₹0";
                })()}
              />
            </div>

            {/* Assignment Section - unchanged */}
            <div className="md:col-span-2 space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="text-sm font-semibold text-slate-800">
                    Assign To - District
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    value={effectiveDistrict}
                    onChange={(e) => setAssignDistrict(e.target.value)}
                    disabled={userMeta.level !== "state"}
                  >
                    {userMeta.level === "state" && <option value="">State Level</option>}
                    {(userMeta.level === "state" ? districts : [userMeta.district || ""]).map(
                      (d) => d && <option key={d} value={d}>{d}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-800">
                    Assign To - Block
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    value={effectiveBlock}
                    onChange={(e) => setAssignBlock(e.target.value)}
                    disabled={userMeta.level === "block"}
                  >
                    <option value="">
                      {userMeta.level === "block"
                        ? userMeta.block || "This Block"
                        : "Select Block"}
                    </option>
                    {(blocksByDistrict[effectiveDistrict || userMeta.district] || []).map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="flex items-end">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Level</p>
                    <p className="text-lg font-medium text-slate-900">
                      {derivedLevel.charAt(0).toUpperCase() + derivedLevel.slice(1)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => router.push("/admin/asset-list")}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#00133c] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60 hover:bg-[#102a63]"
            >
              {saving ? "Saving..." : "Save Asset"}
            </button>
          </div>
        </form>
      </Card>

      {/* QR Scanner Modal */}
      {showScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <Card className="w-full max-w-lg overflow-hidden bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <h3 className="text-xl font-semibold text-slate-900">
                Scan Asset QR Code
              </h3>
              <button
                onClick={() => setShowScanner(false)}
                className="text-slate-500 hover:text-slate-700"
              >
                <CameraOff className="h-6 w-6" />
              </button>
            </div>

            <div className="p-4">
              <div className="aspect-square overflow-hidden rounded-2xl bg-black">
                <Scanner
                  onScan={handleScan}
                  onError={handleScannerError}
                  // constraints removed to use default camera
                  formats={[
                    "qr_code",
                    "code_128",
                    "code_39",
                    "code_93",
                    "codabar",
                    "ean_13",
                    "ean_8",
                    "upc_a",
                    "upc_e",
                    "pdf417",
                    "aztec",
                    "data_matrix",
                    "itf"
                  ]}
                  styles={{
                    container: { width: "100%", height: "100%" },
                    video: { objectFit: "cover" },
                  }}
                />
              </div>

              {scannerError && (
                <div className="mt-4 rounded-lg bg-red-50 p-4 border border-red-200">
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-red-800">Camera Error</p>
                      <p className="mt-1 text-sm text-red-700">{scannerError}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 text-center space-y-3">
                <p className="text-xs text-slate-600">
                  Supported: ID:, Name:, Serial:, Location:, Status:
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      assetId: `TEST-${Date.now().toString().slice(-6)}`,
                      name: "Dell Laptop Pro",
                      serialNumber: "SN123XYZ",
                      location: "IT Room - Floor 3",
                      status: "In Use",
                    }));
                    setScanFeedback([
                      "Asset ID: TEST-123456",
                      "Name: Dell Laptop Pro",
                      "Serial: SN123XYZ",
                      "Location: IT Room - Floor 3",
                      "Status: In Use",
                    ]);
                    setShowScanner(false);
                  }}
                  className="text-sm font-medium text-[#00133c] hover:underline"
                >
                  Simulate Full Scan
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}