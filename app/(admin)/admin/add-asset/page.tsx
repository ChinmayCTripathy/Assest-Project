"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Camera, CameraOff, AlertCircle, QrCode, Download } from "lucide-react";
import QRCode from "qrcode";
import { buildAssetQrPayload, parseAssetQrPayload } from "@/app/lib/asset-qr";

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
  const qrPreviewRef = useRef<HTMLCanvasElement>(null); // For preview modal
  const qrDownloadRef = useRef<HTMLCanvasElement>(null); // For download
  const qrCanvasRef = useRef<HTMLCanvasElement>(null); // Single canvas for both preview and download

  const [activeDomain, setActiveDomain] = useState<string>("medical");

  const [form, setForm] = useState({
    assetId: "",
    name: "",
    type: "",
    category: "",
    location: "",
    status: "Active",
    value: "",
    quantity: "",
    serialNumber: "",
    model: "",
    batchNumber: "",
    batchDate: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanFeedback, setScanFeedback] = useState<string[]>([]);
  const [showScanner, setShowScanner] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);

  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [assetSuggestions, setAssetSuggestions] = useState<string[]>([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [typeSuggestions, setTypeSuggestions] = useState<string[]>([]);
  const [filteredTypeSuggestions, setFilteredTypeSuggestions] = useState<string[]>([]);
  const [showTypeSuggestions, setShowTypeSuggestions] = useState(false);

  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const [filteredCategorySuggestions, setFilteredCategorySuggestions] = useState<string[]>([]);
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);



  // const Scanner = dynamic(
  //   () => import("@yudiel/react-qr-scanner").then((mod) => mod.Scanner),
  //   { ssr: false }
  // );



  const [userMeta] = useState(() => {
    if (typeof window === "undefined")
      return { level: "state", district: "", block: "", email: "" };
    return {
      level: (sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel")) || "state",
      district: sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict") || "",
      block: sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock") || "",
      email: sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "",
    };
  });

  const [assignDistrict, setAssignDistrict] = useState("");
  const [assignBlock, setAssignBlock] = useState("");

  const normalizeBase = () => {
    const raw = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };
  const backendBase = normalizeBase();

  const [metadata, setMetadata] = useState<{ types: Record<string, string[]>; districts: Record<string, string[]> } | null>(null);
  const [isCustomType, setIsCustomType] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      fetch(`${backendBase}/assets/metadata`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        }
      })
        .then((res) => res.json())
        .then((data) => setMetadata(data))
        .catch((err) => console.error("Failed to load metadata", err));

      fetch(`${backendBase}/settings/dataset-context`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        }
      })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.domain) {
            setActiveDomain(data.domain);
          }
        })
        .catch((err) => console.error("Failed to load dataset context", err));
    }
  }, [backendBase]);

  // ... (keeping the middle useEffect for QR generation as is, it doesn't fetch)

  useEffect(() => {
    if (showPreviewModal) {
      const generateQR = async () => {
        if (!form.assetId && !form.name) return;

        const qrData = buildAssetQrPayload({
          assetId: form.assetId,
          name: form.name,
          type: form.type,
          category: form.category,
          serialNumber: form.serialNumber,
          model: form.model,
          batchNumber: form.batchNumber,
          batchDate: form.batchDate,
          location: form.location,
          status: form.status,
          value: form.value,
          quantity: form.quantity,
        });

        const canvas = qrCanvasRef.current;
        if (canvas) {
          try {
            await QRCode.toCanvas(canvas, qrData, {
              width: 400,
              margin: 4,
              errorCorrectionLevel: "H",
              color: { dark: "#000000", light: "#ffffff" },
            });
          } catch (err) {
            console.error("QR generation failed:", err);
          }
        }
      };

      generateQR();
    }
  }, [showPreviewModal, form]);

  useEffect(() => {
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    fetch(`${backendBase}/assets/admin-list`, {
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      }
    })
      .then((res) => res.json())
      .then((data) => {
        console.log("Asset list API raw:", data);

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];

        const names = list
          .map((item: any) => item?.name)
          .filter((n: any) => typeof n === "string" && n.trim() !== "");

        setAssetSuggestions(names);
      })
      .catch((err) => {
        console.error("Failed to load asset list", err);
        setAssetSuggestions([]);
      });
  }, [backendBase]);


  console.log("assetSuggestions:", assetSuggestions);



  const districts = metadata ? Object.keys(metadata.districts) : [];
  const blocksByDistrict = metadata ? metadata.districts : {};

  const effectiveDistrict = userMeta.level === "state" ? assignDistrict : userMeta.district;
  const effectiveBlock = userMeta.level === "block" ? userMeta.block : assignBlock;
  const derivedLevel = effectiveBlock ? "block" : effectiveDistrict ? "district" : "state";
  const [procuredLevel, setProcuredLevel] = useState("");
  const [location, setLocation] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [level, setLevel] = useState(""); // For Level dropdown




  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "Others") {
      setIsCustomType(true);
      setForm((prev) => ({ ...prev, type: "", category: "" }));
      setIsCustomCategory(true);
    } else {
      setIsCustomType(false);
      setIsCustomCategory(false);
      setForm((prev) => ({ ...prev, type: val, category: "" }));
    }
  };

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

  const handleScan = useCallback((detectedCodes: any[]) => {
    if (detectedCodes && detectedCodes.length > 0) {
      const rawText = detectedCodes[0].rawValue.trim();
      const parsed = parseAssetQrPayload(rawText);
      const scannedData: Partial<typeof form> = {};

      if (parsed.assetId) scannedData.assetId = parsed.assetId;
      if (parsed.name) scannedData.name = parsed.name;
      if (parsed.type) scannedData.type = parsed.type;
      if (parsed.category) scannedData.category = parsed.category;
      if (parsed.location) scannedData.location = parsed.location;
      if (parsed.status) scannedData.status = parsed.status;
      if (parsed.serialNumber) scannedData.serialNumber = parsed.serialNumber;
      if (parsed.quantity) scannedData.quantity = String(parsed.quantity);
      if (parsed.value) {
        const cleanValue = parsed.value.replace(/[^\d.]/g, "").trim();
        if (!isNaN(Number(cleanValue))) {
          scannedData.value = cleanValue;
        }
      }

      try {
        const json = JSON.parse(rawText);
        // Numeric barcodes like "123456" are valid JSON but not objects. 
        // Force fallback if not a proper object.
        if (typeof json !== "object" || json === null) throw new Error("Not a JSON object");

        if (json.assetId || json.id || json.tag) scannedData.assetId = json.assetId || json.id || json.tag;
        if (json.name) scannedData.name = json.name;
        if (json.type) scannedData.type = json.type;
        if (json.category) scannedData.category = json.category;
        if (json.location) scannedData.location = json.location;
        if (json.status) scannedData.status = json.status;
        if (json.serialNumber || json.serial) scannedData.serialNumber = json.serialNumber || json.serial;
        const q = Number(json.quantity || json.qty);
        if (!isNaN(q) && q > 0) scannedData.quantity = String(q);
      } catch (e) {
        const lines = rawText.split("\n");
        lines.forEach((line: string) => {
          const trimmed = line.trim();
          const colonIndex = trimmed.indexOf(":");
          if (colonIndex === -1) {
            if (!scannedData.assetId) {
              scannedData.assetId = trimmed;
              scannedData.quantity = "1"; // Auto-set Quantity as 1 for simple barcodes
            }
            return;
          }
          const key = trimmed.substring(0, colonIndex).trim().toLowerCase();
          const value = trimmed.substring(colonIndex + 1).trim();
          if (key === "id" || key === "asset id" || key === "tag") scannedData.assetId = value;
          else if (key.includes("name")) scannedData.name = value;
          else if (key.includes("type")) scannedData.type = value;
          else if (key.includes("category")) scannedData.category = value;
          else if (key.includes("serial")) scannedData.serialNumber = value;
          else if (key.includes("location")) scannedData.location = value;
          else if (key.includes("status")) scannedData.status = value;
          else if (
            key.includes("value") ||
            key.includes("price") ||
            key.includes("amount")
          ) {
            // remove ₹ and commas
            const cleanValue = value.replace(/[₹,]/g, "").trim();
            if (!isNaN(Number(cleanValue))) {
              scannedData.value = cleanValue;
            }
          }

        });
      }

      if (Object.keys(scannedData).length > 0) {
        setForm((prev) => ({ ...prev, ...scannedData }));
        setScanFeedback(["Scan successful!"]);
        setTimeout(() => setScanFeedback([]), 5000);
      }

      setShowScanner(false);
      setScannerError(null);
    }
  }, []);

  const handleScannerError = (err: any) => {
    const msg = err?.message || "Unknown camera error";
    setScannerError(
      msg.includes("Permission denied") || msg.includes("denied")
        ? "Camera access denied. Please allow permission and refresh."
        : msg.includes("not found")
          ? "No camera detected."
          : msg
    );
  };

  // Generate QR Code
  const generateQRCode = async (targetCanvas?: HTMLCanvasElement | null) => {
    const canvas = targetCanvas ?? qrCanvasRef.current;
    if (!canvas) return;

    const qrData = buildAssetQrPayload({
      assetId: form.assetId,
      name: form.name,
      type: form.type,
      category: form.category,
      serialNumber: form.serialNumber,
      model: form.model,
      batchNumber: form.batchNumber,
      batchDate: form.batchDate,
      location: form.location,
      status: form.status,
      value: form.value,
      quantity: form.quantity,
    });

    await QRCode.toCanvas(canvas, qrData, {
      width: 400,
      margin: 4,
      errorCorrectionLevel: "H",
    });
  };




  const downloadQR = () => {
    const canvas = qrDownloadRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `QR_${form.assetId || form.name || "asset"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };


  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    // validation
    if (!form.name.trim() || !form.type.trim() || !form.category.trim() || !form.location.trim()) {
      setError("Asset Name, Type, Category, and Location are required.");
      return;
    }

    if (!form.value.trim()) {
      setError("Asset Value is required.");
      return;
    }

    if (activeDomain === "corporate") {
      if (!form.serialNumber.trim() || !form.model.trim() || !form.batchNumber.trim() || !form.batchDate.trim()) {
        setError("Serial/Model Number, Model, Batch Number, and Batch Date are required.");
        return;
      }
    }

    const qty = Number(form.quantity);
    if (!form.quantity || isNaN(qty) || qty <= 0) {
      setError("Please enter a valid quantity (minimum 1).");
      return;
    }

    setError(null);

    //  Open preview modal first
    setShowPreviewModal(true);
  };



  const handlePrintQrAndSave = async () => {
    try {
      setSaving(true);

      // ✅ Generate QR on hidden canvas
      await generateQRCode(qrDownloadRef.current);

      // ✅ Download from hidden canvas
      const canvas = qrDownloadRef.current;
      if (canvas) {
        const link = document.createElement("a");
        link.download = `QR_${form.assetId || "asset"}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      }

      // ✅ Save asset
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/assets/admin-list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(userMeta.email ? { "x-user-email": userMeta.email } : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
        }),
      });

      if (!res.ok) throw new Error("Failed to save asset");

      setShowPreviewModal(false);
      setShowSuccessModal(true);

      setTimeout(() => router.push("/admin/asset-list"), 2000);
    } catch (err) {
      alert("Something went wrong");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };



  return (
    <div className="space-y-4">
      <PageHeader title="Add New Asset" subtitle="Register a new asset in the system" backHref="/admin/asset-list" />

      {scanFeedback.length > 0 && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-green-600 text-white px-6 py-4 rounded-lg shadow-xl flex flex-col items-center gap-2 animate-pulse">
            <span className="font-semibold">Scan Successful!</span>
          </div>
        </div>
      )}

      <Card className="p-4 md:p-6">
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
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
              <div className="flex gap-3">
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
                  Scan QR Code
                </button>

                <button
                  type="button"
                  onClick={() => generateQRCode()}
                  disabled={!form.assetId && !form.name}
                  className="hidden rounded-lg bg-[#00133c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#102a63] disabled:opacity-50 items-center gap-2 transition"
                >
                  <QrCode className="h-4 w-4" />
                  Generate QR
                </button>

              </div>
            </div>

            <div className="relative">
              <label className="text-sm font-semibold text-slate-800">
                Name / Description *
              </label>

              <input
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                placeholder="Enter Asset Name"
                value={form.name}
                onChange={(e) => {
                  const value = e.target.value;
                  setForm({ ...form, name: value });

                  if (value.trim()) {
                    const matches = assetSuggestions
                      .filter((item) =>
                        item.toLowerCase().includes(value.toLowerCase())
                      )
                      .slice(0, 10); // ✅ limit to 10 suggestions

                    setFilteredSuggestions(matches);
                    setShowSuggestions(matches.length > 0);
                  } else {
                    setFilteredSuggestions([]);
                    setShowSuggestions(false);
                  }
                }}

                onFocus={() => {
                  if (filteredSuggestions.length > 0) {
                    setShowSuggestions(true);
                  }
                }}
                onBlur={() => {
                  setTimeout(() => setShowSuggestions(false), 300);
                }}
              />

              {showSuggestions && filteredSuggestions.length > 0 && (
                <ul className="absolute z-[9999] mt-1 w-full max-h-40 overflow-y-auto rounded-lg border bg-white shadow-lg">
                  {filteredSuggestions.map((item, index) => (
                    <li
                      key={index}
                      onMouseDown={() => {
                        setForm({ ...form, name: item });
                        setShowSuggestions(false);
                      }}
                      className="cursor-pointer px-3 py-2 text-sm hover:bg-slate-100"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>



            <div className="flex gap-3">
              {/* Procured By - wide */}
              <div className="flex gap-3 flex-1">
                {/* Procured By */}
                <div className="flex-3">
                  <label className="text-sm font-semibold text-slate-800">
                    Procured By *
                  </label>
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    placeholder="Enter Procured By"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>

                {/* Label - same height aligned */}
                <div className="w-36 mt-[26px]">
                  <select
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    value={procuredLevel}
                    onChange={(e) => setProcuredLevel(e.target.value)}
                  >
                    <option value="" >Select Level</option>
                    {activeDomain === "corporate" ? (
                      <>
                        <option value="hq">HQ</option>
                        <option value="branch">Branch</option>
                      </>
                    ) : (
                      <>
                        <option value="state">State</option>
                        <option value="district">District</option>
                        <option value="block">Block</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

            </div>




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
                  <option value="">{form.type ? "Select Category" : "Select Type first"}</option>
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
              <label className="text-sm font-semibold text-slate-800">Total Value (Read Only)</label>
              <input
                readOnly
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500"
                value={
                  form.value && form.quantity
                    ? `₹${(
                      (Number(form.value.replace(/[^0-9.]/g, "")) || 0) *
                      (Number(form.quantity) || 0)
                    ).toLocaleString("en-IN")}`
                    : "₹0"
                }
              />
            </div>

            {activeDomain === "corporate" && (
              <>
                <div>
                  <label className="text-sm font-semibold text-slate-800">Serial / Model Number *</label>
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#00133c]"
                    placeholder="Enter Serial/Model Number"
                    value={form.serialNumber}
                    onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-800">Model *</label>
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#00133c]"
                    placeholder="Enter Model"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-800">Batch Number *</label>
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#00133c]"
                    placeholder="Enter Batch Number"
                    value={form.batchNumber}
                    onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-800">Batch Date *</label>
                  <input
                    required
                    type="date"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#00133c]"
                    value={form.batchDate}
                    onChange={(e) => setForm({ ...form, batchDate: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <span className="text-[15px] tracking-wide text-slate-800 font-semibold">
                Stored At:
              </span>

              <div className="flex gap-4 w-full">
                {/* Location */}
                <div className="flex-1 flex flex-col">
                  <label className="text-sm font-semibold text-slate-800">Location</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    placeholder="Enter location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>

                {/* District */}
                <div className="flex-1 flex flex-col">
                  <label className="text-sm font-semibold text-slate-800">
                    {activeDomain === "corporate" ? "Branch / HQ City" : "Block"}
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    value={assignBlock}
                    onChange={(e) => setAssignBlock(e.target.value)}
                    disabled={userMeta.level === "block" || userMeta.level === "branch"}
                  >
                    <option value="">
                      {userMeta.level === "block" || userMeta.level === "branch"
                        ? userMeta.block || (activeDomain === "corporate" ? "This City" : "This Block")
                        : assignDistrict
                          ? (activeDomain === "corporate" ? "Select City" : "Select Block")
                          : (activeDomain === "corporate" ? "Select Area First" : "Please Select District First")}
                    </option>

                    {(blocksByDistrict[assignDistrict] || []).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Block */}
                <div className="flex-1 flex flex-col">
                  <label className="text-sm font-semibold text-slate-800">
                    {activeDomain === "corporate" ? "Branch / HQ Area" : "District"}
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                    value={assignDistrict}
                    onChange={(e) => {
                      const district = e.target.value;
                      setAssignDistrict(district);  // For block list
                      setAssignBlock("");           // Reset block when district changes
                    }}
                  >
                    <option value="">
                      {activeDomain === "corporate" ? "Select Area" : "Select District"}
                    </option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d.charAt(0).toUpperCase() + d.slice(1)}
                      </option>
                    ))}
                  </select>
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

      {/* Generated QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <Card className="w-full max-w-md p-8 bg-white shadow-2xl text-center">
            <h3 className="text-xl font-bold text-slate-900 mb-6">Asset QR Code Ready!</h3>
            <div className="flex justify-center mb-6">
              <canvas ref={qrCanvasRef} className="border-4 border-slate-300 rounded-xl" />
            </div>
            <p className="text-sm text-slate-600 mb-8">
              {form.assetId || form.name || "New Asset"}
            </p>
            <div className="flex justify-center gap-4">
              <button
                onClick={downloadQR}
                className="flex items-center gap-2 rounded-lg bg-[#00133c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#102a63]"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </button>
              <button
                onClick={() => setShowQRModal(false)}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* 🔍 PREVIEW MODAL WITH ONLY QR */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4">
          <Card className="w-full max-w-sm p-6 text-center">
            <h3 className="text-lg font-bold mb-4">Asset QR Code</h3>

            {/* QR Code Canvas */}
            <div className="flex justify-center mb-4">
              <canvas
                ref={qrCanvasRef}
                className="border-4 border-slate-300 rounded-xl"
              />
            </div>

            <p className="text-sm text-slate-600 mb-6">
              {form.assetId || form.name || "New Asset"}
            </p>

            <div className="flex justify-center gap-3">
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 border rounded-lg"
              >
                Cancel
              </button>

              {/* 🔹 REPLACE THE OLD BUTTON WITH THIS */}
              <button
                onClick={handlePrintQrAndSave}
                disabled={saving}
                className="px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-60 flex items-center gap-2"
              >
                💾 Download QR & Save Asset
              </button>
            </div>
          </Card>
        </div>
      )}


      {/* ✅ SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 px-4">
          <Card className="w-full max-w-sm p-8 text-center">
            <h3 className="text-xl font-bold text-green-700 mb-4">
              ✅ Asset Saved Successfully
            </h3>
            <p className="text-sm text-slate-600">
              Redirecting to Asset List...
            </p>
          </Card>
        </div>
      )}

      {/* 📷 QR SCANNER MODAL */}
      {showScanner && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4">
          <Card className="w-full max-w-md p-4 text-center">
            <h3 className="text-lg font-bold mb-3">Scan QR Code</h3>

            <div className="rounded-xl overflow-hidden">
              <Scanner
                onScan={handleScan}
                onError={handleScannerError}
                constraints={{ facingMode: "environment" }}
              />
            </div>

            {scannerError && (
              <p className="mt-3 text-sm text-red-600 flex items-center gap-2 justify-center">
                <AlertCircle className="h-4 w-4" />
                {scannerError}
              </p>
            )}

            <button
              onClick={() => setShowScanner(false)}
              className="mt-4 w-full rounded-lg border px-4 py-2 text-sm font-semibold"
            >
              Close Scanner
            </button>
          </Card>
        </div>
      )}

      {/* 🔒 Hidden canvas ONLY for download */}
      <canvas ref={qrDownloadRef} style={{ display: "none" }} />

    </div>
  );
}
