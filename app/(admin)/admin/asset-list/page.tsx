"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react"; import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Badge } from "@/app/components/Badge";
import { Eye, Filter, Pencil, QrCode, Trash2, Download, History, UploadCloud } from "lucide-react";
import jsPDF from "jspdf";
import { X } from "lucide-react";
// @ts-ignore
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import ImportModal from "@/app/components/ImportModal";
import { useSearchParams } from "next/navigation";
import { Html5QrcodeScanner, Html5Qrcode } from "html5-qrcode";
import { QRCodeSVG } from "qrcode.react";
import QRCode from "qrcode";
import { buildAssetQrPayload, parseAssetQrPayload } from "@/app/lib/asset-qr";


type AssetLocation = {
  district: string;
  block: string;
  location: string;
  statusBreakdown: {
    active: number;
    maintenance: number;
    inStorage: number;
  };
};

type SimpleAsset = {
  id: string;
  name: string;
  type: string;
  category: string;
  location: string;
  status: string;
  value: string;
  quantity?: number;
  // level?: "state" | "district" | "block";
  district?: string;
  block?: string;
  locations?: AssetLocation[];
  parentId?: string;
  createdAt?: string;
};


type ForwardItem = {
  district: string;
  block: string;
  quantity?: number;
  location?: string;
  source?: string; // "main" or index
};

const getAssetQrValue = (asset: SimpleAsset) =>
  buildAssetQrPayload({
    assetId: asset.id,
    name: asset.name,
    type: asset.type,
    category: asset.category,
    location: asset.location,
    status: asset.status,
    value: asset.value,
    quantity: asset.quantity ?? 1,
    district: asset.district,
    block: asset.block,
  });

const downloadAssetPDF = async (asset: any) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  try {
    /* ===== 1. Generate QR Code Image ===== */
    const qrDataUrl = await QRCode.toDataURL(getAssetQrValue(asset), {
      margin: 1,
      width: 200,
      color: {
        dark: "#00133c", // Your theme dark blue
        light: "#ffffff",
      },
    });

    /* ===== 2. Header Design ===== */
    // Top Background Header
    doc.setFillColor(0, 19, 60); // Navy Blue
    doc.rect(0, 0, pageWidth, 45, "F");

    // Title
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("ASSET DETAIL REPORT", 15, 25);

    // Subtitle / Date
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(200, 200, 200);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 15, 33);

    /* ===== 3. QR Code Placement (Top Right) ===== */
    // White box for QR
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(pageWidth - 55, 4, 40, 40, 3, 3, "F");

    doc.addImage(qrDataUrl, "PNG", pageWidth - 53, 6, 36, 36);

    // "SCAN TO SEARCH" text ko bhi thoda adjust kiya taaki barabar dikhe
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text("SCAN TO SEARCH", pageWidth - 35, 48, { align: "center" });

    /* ===== 4. Data Preparation ===== */
    const unitValue = parseFloat((asset.value || "").replace(/[^\d.]/g, "")) || 0;
    const qty = asset.quantity ?? 1;
    const totalValue = unitValue * qty;

    const tableBody = [
      ["Asset Name", asset.name],
      ["Asset ID", asset.id],
      ["Type", asset.type],
      ["Category", asset.category],
      ["District", asset.district || "-"],
      ["Block", asset.block || "-"],
      ["Specific Location", asset.location || "-"],
      ["Current Status", asset.status],
      ["Quantity", qty.toString()],
      ["Value per Unit", `Rs. ${unitValue.toLocaleString("en-IN")}`],
      ["Total Valuation", `Rs. ${totalValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`],
    ];

    /* ===== 5. Draw Table ===== */
    autoTable(doc, {
      startY: 60,
      head: [["Description", "Details"]],
      body: tableBody,
      theme: "striped", // Striped looks cleaner than grid
      headStyles: {
        fillColor: [0, 19, 60],
        fontSize: 12,
        fontStyle: "bold",
        cellPadding: 4,
      },
      styles: {
        fontSize: 10,
        cellPadding: 5,
        valign: 'middle',
      },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 50, textColor: [50, 50, 50] },
        1: { cellWidth: "auto" },
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
    });

    /* ===== 6. Footer ===== */
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);

    /* ===== Save ===== */
    doc.save(`Asset_Report_${asset.id}.pdf`);

  } catch (err) {
    console.error("Error generating PDF:", err);
    alert("Failed to generate PDF with QR code.");
  }
};



const formatValue = (val?: string) => {
  if (!val) return "₹0";
  const num = parseFloat(val.replace(/[^0-9.]/g, "")) || 0;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function formatCreatedDate(dateString?: string | null) {
  if (!dateString) return "-";

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "-";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}



export default function AssetListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [assets, setAssets] = useState<SimpleAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [userLevel, setUserLevel] = useState<"state" | "district" | "block">("state");
  const [userDistrict, setUserDistrict] = useState("");
  const [userBlock, setUserBlock] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [role, setRole] = useState("admin");
  const modalRef = useRef<HTMLDivElement>(null);

  // Movement History Modal state
  const [historyModalAsset, setHistoryModalAsset] = useState<SimpleAsset | null>(null);
  const [historyTimeline, setHistoryTimeline] = useState<any[]>([]);
  const [historyLog, setHistoryLog] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const openMovementHistoryModal = async (asset: SimpleAsset) => {
    setHistoryModalAsset(asset);
    setHistoryLoading(true);
    setHistoryError(null);
    setHistoryTimeline([]);
    setHistoryLog([]);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/assets/${encodeURIComponent(asset.id)}/movements`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("Failed to load movement history");
      const data = await res.json();
      setHistoryTimeline(data.timeline || []);
      setHistoryLog(data.log || []);
    } catch (err: any) {
      setHistoryError(err.message || "Failed to load movement history");
    } finally {
      setHistoryLoading(false);
    }
  };

  const downloadHistoryExcel = (assetName: string, assetId: string, logs: any[]) => {
    const excelData = logs.map((row) => ({
      "Date & Time": formatCreatedDate(row.date),
      "Asset Name": assetName,
      "Asset ID": assetId,
      "From Location": row.from || "-",
      "To Location": row.to || "-",
      "Moved By": row.by || "-",
      "Reason/Action": row.reason || "-",
      "State": row.state || "-",
      "District": row.district || "-",
      "Block": row.block || "-"
    }));
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Movement History");
    XLSX.writeFile(workbook, `Asset_Movement_History_${assetId}.xlsx`);
  };

  const downloadHistoryPdf = (assetName: string, assetId: string, logs: any[]) => {
    const doc = new jsPDF("landscape", "mm", "a4");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Asset Movement History", 148, 20, { align: "center" });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Asset Name : ${assetName}`, 14, 30);
    doc.text(`Asset ID : ${assetId}`, 14, 36);

    const tableBody = logs.map((row) => [
      formatCreatedDate(row.date),
      row.from || "-",
      row.to || "-",
      row.by || "-",
      row.reason || "-",
      row.state || "-",
      row.district || "-",
      row.block || "-"
    ]);

    autoTable(doc, {
      startY: 42,
      head: [[
        "Date & Time",
        "From",
        "To",
        "Moved By",
        "Reason",
        "State",
        "District",
        "Block"
      ]],
      body: tableBody,
      theme: "grid",
      headStyles: {
        fillColor: [0, 19, 60],
        textColor: 255,
        fontStyle: "bold",
        fontSize: 9
      },
      bodyStyles: {
        fontSize: 9
      }
    });

    doc.save(`Asset_Movement_History_${assetId}.pdf`);
  };


  // Filters
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [fromDate, setFromDate] = useState(searchParams.get("fromDate") || "");
  const [toDate, setToDate] = useState(searchParams.get("toDate") || "");

  // Reset page to 1 whenever filters or search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, levelFilter, statusFilter, typeFilter, categoryFilter, fromDate, toDate]);

  // Forwarding & Modals
  const [forwardingId, setForwardingId] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [viewAsset, setViewAsset] = useState<SimpleAsset | null>(null);
  const [editAsset, setEditAsset] = useState<SimpleAsset | null>(null);
  const [editLocationIndex, setEditLocationIndex] = useState(0); // Track which location is being edited
  const [editSuccessMessage, setEditSuccessMessage] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<{ districts: Record<string, string[]>; types?: Record<string, string[]> } | null>(null);

  const [forwardingAsset, setForwardingAsset] = useState<SimpleAsset | null>(null);
  const [forwardItems, setForwardItems] = useState<ForwardItem[]>([]);
  const [totalQty, setTotalQty] = useState(0);
  const [locationPopup, setLocationPopup] = useState<AssetLocation[] | null>(null);

  const getStatusSummary = (asset: SimpleAsset) => {
    let active = 0;
    let maintenance = 0;
    let inStorage = 0;

    asset.locations?.forEach((loc) => {
      active += loc.statusBreakdown?.active || 0;
      maintenance += loc.statusBreakdown?.maintenance || 0;
      inStorage += loc.statusBreakdown?.inStorage || 0;
    });

    return { active, maintenance, inStorage };
  };

  const [showScanner, setShowScanner] = useState(false);

  // ... inside your file, but outside the main component
  const QrScannerComponent = ({ onScanSuccess }: { onScanSuccess: (text: string) => void }) => {
    const scannerRef = useRef<Html5Qrcode | null>(null);
    // Track if we are currently starting/stopping to prevent collisions
    const isTransitioning = useRef(false);

    useEffect(() => {
      let isMounted = true;

      const startScanner = async () => {
        // 1. Prevent overlapping transitions
        if (isTransitioning.current) return;

        try {
          isTransitioning.current = true;

          if (!scannerRef.current) {
            scannerRef.current = new Html5Qrcode("qr-reader");
          }

          const config = { fps: 10, qrbox: { width: 250, height: 250 } };

          if (isMounted && !scannerRef.current.isScanning) {
            await scannerRef.current.start(
              { facingMode: "environment" },
              config,
              (decodedText) => {
                // Just pass the text up to the parent!
                onScanSuccess(decodedText);
              },
              () => { /* Frame fail */ }
            );
          }
        } catch (err) {
          console.error("Camera start error:", err);
        } finally {
          isTransitioning.current = false;
        }
      };

      // Use a small delay to ensure DOM is ready and previous instances are cleared
      const timeoutId = setTimeout(startScanner, 100);

      return () => {
        isMounted = false;
        clearTimeout(timeoutId);

        const stopScanner = async () => {
          if (scannerRef.current && scannerRef.current.isScanning) {
            try {
              // Ensure we don't try to stop if already transitioning
              if (!isTransitioning.current) {
                await scannerRef.current.stop();
                scannerRef.current.clear();
              }
            } catch (e) {
              console.error("Cleanup error", e);
            }
          }
        };
        stopScanner();
      };
    }, [onScanSuccess]);

    return <div id="qr-reader" className="w-full h-full mx-auto overflow-hidden rounded-lg" />;
  };

  const handleScan = (data: any) => {
    if (!data) return;

    try {
      let rawText = typeof data === 'string' ? data : (data.text || "");

      const parsed = parseAssetQrPayload(rawText);
      setSearch(
        parsed.assetId ||
        parsed.serialNumber ||
        parsed.name ||
        parsed.location ||
        parsed.category ||
        parsed.type ||
        parsed.rawText.substring(0, 60)
      );

      setCurrentPage(1);
      setShowScanner(false);
    } catch (e) {
      console.error("Scan error:", e);
      setShowScanner(false);
    }
  };


  const filteredAssets = assets.filter((asset) => {
    const searchTerm = search.toLowerCase().trim();

    if (!searchTerm) {
      const otherFiltersActive = levelFilter || statusFilter || typeFilter || categoryFilter;
      if (asset.parentId && !otherFiltersActive) return false;
      return true;
    }

    const searchLower = searchTerm;
    const searchableValues = [
      asset.name,
      asset.id,
      asset.type,
      asset.category,
      asset.location,
      asset.status,
      asset.district,
      asset.block,
    ]
      .filter(Boolean)
      .map((value) => String(value).toLowerCase());

    const matchesSearch = searchableValues.some(
      (value) => value.includes(searchLower) || searchLower.includes(value)
    );

    const matchesCategory = categoryFilter ? asset.category === categoryFilter : true;
    const matchesType = typeFilter ? asset.type === typeFilter : true;
    const matchesStatus = statusFilter ? asset.status === statusFilter : true;

    const filtersActive = searchTerm !== "" ||
      levelFilter !== "" ||
      statusFilter !== "" ||
      typeFilter !== "" ||
      categoryFilter !== "";

    if (asset.parentId && !filtersActive) return false;

    return matchesSearch && matchesCategory && matchesType && matchesStatus;
  });

  const usedQty = forwardItems.reduce((s, i) => s + (i.quantity ?? 0), 0);
  const remainingQty = totalQty - usedQty;
  const viewModalRef = useRef<HTMLDivElement>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const paginatedAssets = filteredAssets.slice(   // ← now this is SAFE
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredAssets.length / itemsPerPage);

  const startItem =
    filteredAssets.length === 0
      ? 0
      : (currentPage - 1) * itemsPerPage + 1;

  const endItem = Math.min(
    currentPage * itemsPerPage,
    filteredAssets.length
  );


  const updateItem = (index: number, data: Partial<ForwardItem>) => {
    setForwardItems(items =>
      items.map((it, i) => (i === index ? { ...it, ...data } : it))
    );
  };

  const addMore = () => {
    if (remainingQty <= 0) return;

    setForwardItems(prev => [
      ...prev, // keep existing rows
      { district: "", block: "", quantity: undefined }, // add new empty row
    ]);
  };


  const removeItem = (index: number) => {
    setForwardItems(items => items.filter((_, i) => i !== index));
  };


  const normalizeBase = (): string => {
    const raw =
      process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:4000/api";
    return raw.replace(/\/+$/g, "");
  };

  const capitalize = (text: string) =>
    text.charAt(0).toUpperCase() + text.slice(1);


  const backendBase = normalizeBase();

  useEffect(() => {
    if (typeof window !== "undefined" && backendBase) {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      fetch(`${backendBase}/assets/metadata`, { headers })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load metadata");
          return res.json();
        })
        .then((data) => setMetadata(data))
        .catch((err) => console.error("Failed to load metadata", err));
    }
  }, [backendBase]);

  useEffect(() => {
    if (!viewAsset) return;

    const handleDoubleClickOutside = (event: MouseEvent) => {
      if (
        viewModalRef.current &&
        !viewModalRef.current.contains(event.target as Node)
      ) {
        setViewAsset(null);
      }
    };

    document.addEventListener("dblclick", handleDoubleClickOutside);
    return () => document.removeEventListener("dblclick", handleDoubleClickOutside);
  }, [viewAsset]);


  const districts = metadata ? Object.keys(metadata.districts) : [];
  const blocksByDistrict = metadata ? metadata.districts : {};

  const uniqueTypes = useMemo(() => {
    if (metadata && metadata.types) {
      return Object.keys(metadata.types).sort();
    }
    return Array.from(new Set(assets.map((a) => a.type))).sort();
  }, [metadata, assets]);

  const categoriesForSelectedType = useMemo(() => {
    if (typeFilter) {
      if (metadata && metadata.types && metadata.types[typeFilter]) {
        return metadata.types[typeFilter];
      }
      return Array.from(new Set(assets.filter((a) => a.type === typeFilter).map((a) => a.category))).sort();
    }
    return [];
  }, [typeFilter, metadata, assets]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const level = (sessionStorage.getItem("userLevel") || localStorage.getItem("userLevel")) as any;
    setUserLevel(level || "state");
    setUserDistrict(sessionStorage.getItem("userDistrict") || localStorage.getItem("userDistrict") || "");
    setUserBlock(sessionStorage.getItem("userBlock") || localStorage.getItem("userBlock") || "");
    setUserEmail(sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "");
    const r = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    if (r) setRole(r);
  }, []);

  useEffect(() => {
    const abortController = new AbortController();
    const load = async () => {
      try {
        setLoading(true);
        setActionMessage(null);
        const url = new URL(`${backendBase}/assets/admin-list`);
        if (search.trim()) url.searchParams.set("q", search.trim());
        if (levelFilter) url.searchParams.set("level", levelFilter);
        if (statusFilter) url.searchParams.set("status", statusFilter);
        if (typeFilter) url.searchParams.set("type", typeFilter);
        if (categoryFilter) url.searchParams.set("category", categoryFilter);
        if (fromDate) url.searchParams.set("fromDate", fromDate);
        if (toDate) url.searchParams.set("toDate", toDate);

        const token = sessionStorage.getItem("token") || localStorage.getItem("token");

        const res = await fetch(url.toString(), {
          signal: abortController.signal,
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(userEmail ? { "x-user-email": userEmail } : {}),
            ...(userLevel ? { "x-user-level": userLevel } : {}),
            ...(userDistrict ? { "x-user-district": userDistrict } : {}),
            ...(userBlock ? { "x-user-block": userBlock } : {}),
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
        });
        if (!res.ok) throw new Error("Failed to load assets");
        const data = await res.json();
        setAssets(data || []);
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        setError(err.message || "Failed to load assets");
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => abortController.abort();
  }, [backendBase, search, levelFilter, statusFilter, typeFilter, categoryFilter, refreshKey, userEmail, userLevel, userDistrict, userBlock, fromDate, toDate]);

  const startForward = (asset: SimpleAsset) => {
    if (userLevel === "block") return;

    const qty = asset.quantity ?? 1;
    // const d = asset.district || userDistrict || districts[0];
    // const b = blocksByDistrict[d]?.[0] || "";

    setTotalQty(qty);
    setForwardingAsset(asset);

    setForwardItems([
      { district: "", block: "", quantity: undefined, source: "main" },
    ]);
  };

  const confirmForward = async () => {
    if (!backendBase || !forwardingAsset) return;

    try {
      const payload = {
        forwards: forwardItems.map((f) => ({
          district: f.district,
          block: f.block,
          quantity: f.quantity,
          source: f.source || "main",
          location: f.location
        })),
      };

      const token = sessionStorage.getItem("token") || localStorage.getItem("token");

      const res = await fetch(
        `${backendBase}/assets/${encodeURIComponent(forwardingAsset.id)}/forward`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(userEmail ? { "x-user-email": userEmail } : {}),
            ...(userLevel ? { "x-user-level": userLevel } : {}),
            ...(token ? { "Authorization": `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        setError(err.message || "Failed to forward asset");
        return;
      }

      // 1. Show Success Message
      setActionMessage("Asset Forwarded Successfully");

      // 2. Close the forwarding modal immediately
      const assetIdForHistory = forwardingAsset.id; // Store ID before clearing
      setForwardingAsset(null);

      // 3. Wait 1.5 seconds so user can see the success message, then redirect
      setTimeout(() => {
        setActionMessage(null);
        router.push(`/admin/movement-history?assetId=${encodeURIComponent(assetIdForHistory)}`);
      }, 1500);

    } catch (err) {
      console.error(err);
      setError("An error occurred while forwarding");
    }
  };



  const saveAsset = async (asset: SimpleAsset) => {
    try {
      // Recalculate total quantity from locations if available
      let totalQty = asset.quantity;
      if (asset.locations && asset.locations.length > 0) {
        totalQty = asset.locations.reduce((sum, loc) =>
          sum + (loc.statusBreakdown.active + loc.statusBreakdown.maintenance + loc.statusBreakdown.inStorage), 0
        );
      }

      // Update the asset object with recalculated quantity
      const assetToSave = { ...asset, quantity: totalQty };

      if (!assetToSave.name?.trim() || !assetToSave.type?.trim() || !assetToSave.category?.trim() || !assetToSave.location?.trim()) {
        setError("Name, Type, Category, and Location are required.");
        return;
      }
      if (!String(assetToSave.value || "").trim()) {
        setError("Asset value is required.");
        return;
      }
      if (!assetToSave.quantity || assetToSave.quantity <= 0) {
        setError("Quantity must be at least 1.");
        return;
      }
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/assets/admin-list/${encodeURIComponent(assetToSave.id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...assetToSave,
          quantity: Number(assetToSave.quantity) || 1,
          value: assetToSave.value,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Update failed");
      }

      setEditSuccessMessage("Changes Saved Successfully");
      setRefreshKey((k) => k + 1);

      // Close modal after delay to show message
      setTimeout(() => {
        setEditSuccessMessage(null);
        setEditAsset(null);
      }, 1500);

      setActionMessage("Asset updated");
    } catch (err: any) {
      setError(err.message || "Failed to update asset");
    }
  };

  const deleteAsset = async (asset: SimpleAsset) => {
    if (!confirm(`Delete ${asset.name}? This action cannot be undone.`)) return;
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/assets/admin-list/${encodeURIComponent(asset.id)}`, {
        method: "DELETE",
        headers: {
          ...(userEmail ? { "x-user-email": userEmail } : {}),
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      setActionMessage("Asset deleted");
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setError(err.message || "Failed to delete asset");
    }
  };

  const formatValue = (val: string) => {
    if (!val) return "₹0";
    // Remove any unwanted symbols, keep only digits, comma, dot
    const cleaned = val.replace(/[^\d.,]/g, "");
    return `₹${cleaned}`;
  };

  // Client-side CSV Export - Downloads directly to user's Downloads folder
  const exportCsv = () => {
    const headers = [
      "Name",
      "Type",
      "Category",
      "Location",
      "Level",
      "District",
      "Block",
      "Status",
      "Value per Unit",
      "Quantity",
      "Total Value"
    ];

    const rows = filteredAssets.map((a) => {
      const unitValue = parseFloat((a.value || "").replace(/[^\d.]/g, "")) || 0;
      const qty = a.quantity ?? 1;
      const totalValue = unitValue * qty;

      return [
        a.name || "",
        a.type || "",
        a.category || "",
        a.location || "",
        // a.level || "state",
        a.district || "",
        a.block || "",
        a.status || "",
        a.value || "₹0",
        qty,
        totalValue > 0 ? `₹${totalValue.toFixed(2)}` : "₹0"
      ];
    });

    // Build CSV content
    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      const escapedRow = row.map((field) =>
        `"${String(field).replace(/"/g, '""')}"`
      );
      csvContent += escapedRow.join(",") + "\n";
    });

    // Create and trigger download
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `asset-list-report-${new Date().toISOString().split("T")[0]}.csv`;
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!forwardingAsset) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setForwardingAsset(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [forwardingAsset]);

  return (
    <div className="space-y-4">
      {actionMessage && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[200] animate-in fade-in zoom-in duration-300">
          <div className="bg-emerald-600 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500">
            <div className="bg-white/20 rounded-full p-1">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="font-bold tracking-wide">{actionMessage}</span>
          </div>
        </div>
      )}
      <PageHeader
        title="Asset List"
        subtitle="Manage and track all organizational assets"
        backHref="/admin/dashboard"
        actions={
          role !== "auditor" ? (
            <Link
              href="/admin/add-asset"
              className="flex items-center gap-2 rounded-lg bg-[#00133c] px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#102a63]"
            >
              <span>+ Add Asset</span>
            </Link>
          ) : undefined
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full md:flex-1">
              <input
                className="w-full rounded-full border border-slate-200 pl-4 pr-12 py-2 text-sm focus:border-[#00133c] focus:ring-1 focus:ring-[#00133c] outline-none shadow-sm transition-all"
                placeholder="Search assets by name, ID, or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                onClick={() => setShowScanner(true)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#00133c] transition-all duration-200 hover:scale-125 active:scale-95 origin-center flex items-center justify-center"
                title="Scan QR Code"
              >
                <QrCode className="h-5 w-5" />
              </button>
            </div>

            <button
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>

            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-green-600 bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 transition"
            >
              <Download className="h-4 w-4" />
              Download Excel
            </button>

            {role !== "auditor" && (
              <button
                onClick={() => setShowImport(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                <UploadCloud className="h-4 w-4" />
                Import Data
              </button>
            )}
          </div>

          {showFilters && (
            <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 md:grid-cols-2 lg:grid-cols-4">
              {/* <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Level</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                >
                  <option value="">All Levels</option>
                  <option value="state">State</option>
                  <option value="district">District</option>
                  <option value="block">Block</option>
                </select>
              </div> */}

              {/* <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Status</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="In Storage">In Storage</option>
                </select>
              </div> */}

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Type</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setCategoryFilter("");
                  }}
                >
                  <option value="">All Types</option>
                  {uniqueTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1">Category</label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  disabled={!typeFilter}
                >
                  <option value="">{typeFilter ? "All Categories" : "Select Type first"}</option>
                  {categoriesForSelectedType.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={() => {
                    setLevelFilter("");
                    setStatusFilter("");
                    setTypeFilter("");
                    setCategoryFilter("");
                  }}
                  className="w-24 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  Clear All
                </button>
              </div>

            </div>
          )}


          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">
              All Assets ({filteredAssets.length})
            </p>
            {/* <Link
              href="/admin/scan-asset"
              className="inline-flex items-center gap-2 rounded-lg border border-[#00133c] px-3 py-2 text-sm font-semibold text-[#00133c] hover:bg-[#00133c]/5"
            >
              <QrCode className="h-4 w-4" />
              Scan QR
            </Link> */}
          </div>
        </div>

        {actionMessage && <p className="mt-2 text-xs text-emerald-600">{actionMessage}</p>}
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="px-2 py-2 whitespace-nowrap">Sl No.</th>
                <th className="px-2 py-2">Asset ID</th>
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Category</th>
                <th className="px-2 py-2">Location</th>
                <th className="px-2 py-2"></th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Value per Unit</th>
                <th className="px-2 py-2">Qty</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={9} className="px-2 py-8 text-center text-slate-500">
                    Loading assets...
                  </td>
                </tr>
              )}
              {!loading && filteredAssets.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-2 py-8 text-center text-slate-500">
                    No assets found matching your filters.
                  </td>
                </tr>
              )}
              {!loading &&
                paginatedAssets.map((asset, idx) => (
                  <tr key={asset.id} className="px-2 py-2 text-slate-600 font-semibold">
                    <td className="px-3 py-3">
                      {(currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="px-2 py-2 font-semibold text-slate-600">{asset.id}</td>
                    <td className="px-2 py-3 font-semibold">{asset.name}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.type}</td>
                    <td className="px-2 py-2 text-slate-600">{asset.category}</td>
                    <td className="px-2 py-2 text-slate-600">
                      {asset.locations && asset.locations.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setLocationPopup(asset.locations!)}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-100 border border-blue-200 transition-colors"
                        >
                          Multiple Locations ({asset.locations.length})
                        </button>
                      ) : (
                        <span>{asset.locations?.[0]?.location || asset.location}</span>
                      )}
                    </td>

                    <td className="px-2 py-2 text-slate-600">
                    </td>
                    <td className="px-2 py-2 text-xs">
                      {(() => {
                        const s = getStatusSummary(asset);

                        return (
                          <div className="space-y-1">

                            <div className="text-emerald-700 font-semibold">
                              Active: {s.active}
                            </div>

                            {/* ✅ FIXED */}
                            <div className="text-amber-700 font-semibold inline-flex items-center whitespace-nowrap">
                              Maintenance: {s.maintenance}
                            </div>

                            <div className="text-slate-600 font-semibold">
                              In Storage: {s.inStorage}
                            </div>

                          </div>
                        );
                      })()}
                    </td>


                    <td className="px-2 py-2 text-slate-900">{formatValue(asset.value)}</td>
                    <td className="px-2 py-2 text-slate-900">
                      {(() => {
                        const total = asset.quantity ?? 0;
                        const tooltip = (asset.locations || []).map(l =>
                          `${l.district} - ${l.block}: ${l.statusBreakdown.active + l.statusBreakdown.maintenance + l.statusBreakdown.inStorage} (A:${l.statusBreakdown.active}/M:${l.statusBreakdown.maintenance}/S:${l.statusBreakdown.inStorage})`
                        ).join("\n");

                        return (
                          <div title={tooltip} className="cursor-help decoration-dashed underline decoration-slate-300 underline-offset-2">
                            {total}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-2 whitespace-nowrap text-[#00133c] overflow-x-auto">
                        <button
                          aria-label="View"
                          title="View Details"
                          onClick={() => setViewAsset(asset)}
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {role !== "auditor" && (
                          <>
                            <button
                              aria-label="Edit"
                              title="Edit"
                              onClick={() => setEditAsset(asset)}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            <button
                              aria-label="Delete"
                              title="Delete"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => deleteAsset(asset)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>

                          </>
                        )}
                        <button
                          onClick={() => openMovementHistoryModal(asset)}
                          title="Movement History"
                          className="inline-flex items-center justify-center rounded-md bg-[#00133c]/10 p-1.5 text-[#00133c] hover:bg-[#00133c]/20"
                        >
                          <History className="h-4 w-4" />
                        </button>

                        {role !== "auditor" && (
                          <button
                            aria-label="Forward"
                            disabled={userLevel === "block"}
                            onClick={() => startForward(asset)}
                            className={`rounded-md px-2 py-1 text-xs font-semibold ${userLevel === "block"
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                              : "bg-[#00133c]/10 text-[#00133c] hover:bg-[#00133c]/20"
                              }`}                          >
                            Forward
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!loading && filteredAssets.length > itemsPerPage && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            <div className="text-sm text-slate-700">
              Showing{" "}
              <span className="font-semibold">{startItem}</span>–
              <span className="font-semibold">{endItem}</span>{" "}
              of{" "}
              <span className="font-semibold">{filteredAssets.length}</span> items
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

              {/* Sliding page numbers (7 max) */}
              {(() => {
                const maxVisible = 7;
                const pageNumbers: number[] = [];

                if (totalPages <= maxVisible) {
                  for (let i = 1; i <= totalPages; i++) {
                    pageNumbers.push(i);
                  }
                } else {
                  let start = Math.max(currentPage - Math.floor(maxVisible / 2), 1);
                  let end = start + maxVisible - 1;

                  if (end > totalPages) {
                    end = totalPages;
                    start = end - maxVisible + 1;
                  }

                  for (let i = start; i <= end; i++) {
                    pageNumbers.push(i);
                  }
                }

                return pageNumbers.map((page) => (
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

      {/* Forwarding Modal */}
      {forwardingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div
            ref={modalRef}
            className="relative w-full max-w-4xl rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Forward Asset
                </h3>
                {/* ADD THIS LINE */}
                <p className="text-sm font-semibold text-blue-600 uppercase tracking-wide">
                  {forwardingAsset.name}
                </p>
              </div>

              <button
                onClick={() => setForwardingAsset(null)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              {forwardItems.map((item, index) => {
                const source = item.source || "main";
                const isMain = source === "main";

                let maxQty = 0;
                let locLabel = "";

                if (isMain) {
                  const fLoc = forwardingAsset.locations?.[0];
                  if (fLoc) {
                    maxQty = fLoc.statusBreakdown.active || 0;
                    locLabel = `${fLoc.location || ""} (${fLoc.district}-${fLoc.block})`;
                  }
                } else {
                  const locIdx = parseInt(source, 10);
                  const fLoc = forwardingAsset.locations?.[locIdx];
                  if (fLoc) {
                    maxQty = fLoc.statusBreakdown.active || 0;
                    locLabel = `${fLoc.location || ""} (${fLoc.district}-${fLoc.block})`;
                  }
                }

                const usedForSource = forwardItems
                  .filter(i => (i.source || "main") === source)
                  .reduce((sum, i) => sum + (i.quantity || 0), 0);

                const remainingForSource = maxQty - usedForSource;

                return (
                  <div
                    key={index}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50"
                  >
                    <div className="flex flex-col gap-4">

                      {/* FROM */}
                      <div className="flex items-center gap-4 border-b border-slate-200 pb-3">
                        <span className="text-xs font-bold text-slate-500 uppercase min-w-[40px]">
                          From
                        </span>

                        <div className="flex-1">
                          <select
                            value={item.source || "main"}
                            onChange={(e) =>
                              updateItem(index, { source: e.target.value })
                            }
                            className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 text-sm font-medium"
                          >
                            {forwardingAsset.locations?.map((loc, i) => (
                              <option key={i} value={i.toString()}>
                                {loc.district} - {loc.block}{" "}
                                {loc.location ? `(${loc.location})` : ""} — Qty:
                                {loc.statusBreakdown.active}
                              </option>
                            ))}
                          </select>
                        </div>

                        {forwardItems.length > 1 && (
                          <button
                            onClick={() => removeItem(index)}
                            className="text-xs font-semibold text-rose-600 hover:bg-rose-50 px-2 py-1 rounded"
                          >
                            Remove Row
                          </button>
                        )}
                      </div>

                      {/* TO */}
                      <div className="flex items-start gap-4">
                        <span className="text-xs font-bold text-slate-500 uppercase min-w-[40px] pt-2">
                          To
                        </span>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 flex-1">
                          <select
                            value={item.district}
                            onChange={(e) =>
                              updateItem(index, {
                                district: e.target.value,
                                block: "",
                              })
                            }
                            className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                          >
                            <option value="">Select District</option>
                            {districts.map(d => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>

                          <select
                            value={item.block}
                            disabled={!item.district}
                            onChange={(e) =>
                              updateItem(index, { block: e.target.value })
                            }
                            className="border border-slate-300 rounded-md px-3 py-2 text-sm disabled:bg-slate-100"
                          >
                            <option value="">Select Block</option>
                            {(blocksByDistrict[item.district] || []).map(b => (
                              <option key={b} value={b}>
                                {b}
                              </option>
                            ))}
                          </select>

                          <input
                            placeholder="Enter location"
                            value={item.location ?? ""}
                            onChange={(e) =>
                              updateItem(index, { location: e.target.value })
                            }
                            className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                          />

                          <input
                            type="number"
                            min={1}
                            placeholder="Qty" // The placeholder
                            value={item.quantity === undefined || item.quantity === null ? "" : item.quantity}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateItem(index, {
                                quantity: val === "" ? undefined : Number(val),
                              });
                            }}
                            className={`border rounded-md px-3 py-2 text-sm w-full outline-none transition-all ${(item.quantity || 0) > maxQty
                              ? "border-rose-300 bg-rose-50 text-rose-700"
                              : "border-slate-300 focus:border-[#00133c]"
                              }`}
                          />
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="pl-[56px] flex gap-4 text-xs">
                        <span
                          className={
                            remainingForSource < 0
                              ? "text-rose-600"
                              : "text-emerald-600"
                          }
                        >
                          Remaining for Source: {remainingForSource}
                        </span>
                        <span className="text-slate-400">|</span>
                        <span className="text-slate-500">
                          Total Available: {maxQty}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-6 flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={addMore}
                className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                + Add Row
              </button>

              <button
                onClick={confirmForward}
                disabled={(() => {
                  const usage: Record<string, number> = {};
                  for (const i of forwardItems) {
                    const s = i.source || "main";
                    usage[s] = (usage[s] || 0) + (i.quantity || 0);
                  }
                  const fLocs = forwardingAsset.locations || [];
                  for (const k of Object.keys(usage)) {
                    const idx = parseInt(k, 10);
                    if (!isNaN(idx) && usage[k] > (fLocs[idx]?.statusBreakdown.active || 0))
                      return true;
                  }
                  return false;
                })()}
                className="rounded-lg bg-[#00133c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00133c]/90 disabled:opacity-50"
              >
                Confirm Forward
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Asset Modal */}
      {viewAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm"
          onClick={() => setViewAsset(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-[32px] bg-white p-8 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-[#1e293b]">Asset Details</h3>
              <button
                onClick={() => setViewAsset(null)}
                className="rounded-full bg-slate-50 p-2 text-slate-400 hover:text-slate-600 transition-colors border border-slate-100"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex flex-col md:flex-row gap-8">
              {/* LEFT: QR CODE + DOWNLOAD BUTTON */}
              <div className="flex flex-col items-center justify-center p-6 bg-[#f8fafc] rounded-[24px] border border-slate-100 border-dashed min-w-[220px]">
                <div id="qr-code-download" className="bg-white p-3 rounded-xl shadow-sm mb-3">
                  <QRCodeSVG
                    value={getAssetQrValue(viewAsset)}
                    size={160}
                    level={"H"}
                    includeMargin={true}
                    bgColor="#ffffff"
                    fgColor="#00133c"
                  />
                </div>

                <button
                  onClick={() => {
                    const svg = document.querySelector("#qr-code-download svg") as SVGElement;
                    if (!svg) return;
                    const svgData = new XMLSerializer().serializeToString(svg);
                    const canvas = document.createElement("canvas");
                    const ctx = canvas.getContext("2d");
                    const img = new Image();
                    img.onload = () => {
                      canvas.width = img.width;
                      canvas.height = img.height;
                      ctx?.drawImage(img, 0, 0);
                      const pngFile = canvas.toDataURL("image/png");
                      const downloadLink = document.createElement("a");
                      downloadLink.download = `QR_${viewAsset.id}.png`;
                      downloadLink.href = pngFile;
                      downloadLink.click();
                    };
                    img.src = "data:image/svg+xml;base64," + btoa(svgData);
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-bold text-blue-600 hover:text-blue-800 transition-colors uppercase tracking-widest mb-3 bg-blue-50 px-3 py-1.5 rounded-full"
                >
                  <Download className="h-3 w-3" />
                  Download QR
                </button>

                <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-[0.15em] text-center">
                  Scan to search asset
                </p>
              </div>

              {/* RIGHT: DATA GRID */}
              <div className="flex-1">
                <h4 className="text-[22px] font-bold text-[#334155] mb-4">{viewAsset.name}</h4>
                <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-[15px]">
                  <p className="text-[#64748b]">ID: <span className="text-[#334155] font-semibold ml-1">{viewAsset.id}</span></p>
                  <p className="text-[#64748b]">Type: <span className="text-[#334155] font-semibold ml-1">{viewAsset.type}</span></p>
                  <p className="text-[#64748b]">Category: <span className="text-[#334155] font-semibold ml-1">{viewAsset.category}</span></p>
                  <p className="text-[#64748b]">Status: <span className="text-[#334155] font-semibold ml-1">{viewAsset.status}</span></p>
                  <p className="text-[#64748b]">District: <span className="text-[#334155] font-semibold ml-1">{viewAsset.district || "-"}</span></p>
                  <p className="text-[#64748b]">Block: <span className="text-[#334155] font-semibold ml-1">{viewAsset.block || "-"}</span></p>
                  <p className="text-[#64748b]">Quantity: <span className="text-[#334155] font-semibold ml-1">{viewAsset.quantity ?? 1}</span></p>
                  <p className="text-[#64748b]">Value/Unit: <span className="text-[#334155] font-semibold ml-1">{formatValue(viewAsset.value)}</span></p>
                  <p className="text-[#64748b] col-span-2">Location: <span className="text-[#334155] font-semibold ml-1">{viewAsset.location}</span></p>

                  <div className="col-span-2 pt-4 mt-2 border-t border-slate-100 flex justify-between items-center">
                    <p className="text-[#64748b]">Total Value:
                      <span className="text-[#0f172a] font-bold ml-2 text-lg">
                        {(() => {
                          const v = parseFloat((viewAsset.value || "").replace(/[^0-9.]/g, "") || "0");
                          const q = viewAsset.quantity ?? 1;
                          return `₹${(v * q).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
                        })()}
                      </span>
                    </p>
                    <p className="text-[#64748b] text-sm">Created: <span className="text-[#334155] font-medium ml-1">{formatCreatedDate(viewAsset.createdAt)}</span></p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                className="w-full rounded-2xl bg-[#00133c] py-4 text-[15px] font-bold text-white hover:bg-[#0a1d4a] transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/10"
                onClick={() => downloadAssetPDF(viewAsset)}
              >
                <Download className="h-5 w-5" />
                Download PDF Report
              </button>
            </div>
          </div>
        </div>
      )}



      {/* Edit Asset Modal */}
      {editAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setEditAsset(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Edit Asset
              </h3>

              {/* Close Icon */}
              <button
                onClick={() => setEditAsset(null)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-slate-800">
                  Name
                </label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={editAsset.name || ""}
                  onChange={(e) =>
                    setEditAsset({ ...editAsset, name: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">
                  Type
                </label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={editAsset.type || ""}
                  onChange={(e) =>
                    setEditAsset({ ...editAsset, type: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-800">
                  Category
                </label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={editAsset.category || ""}
                  onChange={(e) =>
                    setEditAsset({ ...editAsset, category: e.target.value })
                  }
                />
              </div>

              {/* Location Section */}
              <div className="md:col-span-2 space-y-4">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                    Select Location to Edit
                  </label>

                  <div className="flex gap-2">
                    <select
                      className="flex-1 text-sm border-slate-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      value={editLocationIndex}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "new") {
                          const newLoc: AssetLocation = {
                            district: districts[0] || "",
                            block: "",
                            location: "New Location",
                            statusBreakdown: {
                              active: 0,
                              maintenance: 0,
                              inStorage: 0,
                            },
                          };
                          const newLocs = [...(editAsset.locations || []), newLoc];
                          setEditAsset({ ...editAsset, locations: newLocs });
                          setEditLocationIndex(newLocs.length - 1);
                        } else {
                          setEditLocationIndex(Number(val));
                        }
                      }}
                    >
                      {editAsset.locations?.map((l, i) => (
                        <option key={i} value={i}>
                          {l.district} - {l.block} ({l.location})
                        </option>
                      ))}
                      <option value="new">+ Add New Location</option>
                    </select>

                    {editAsset.locations && editAsset.locations.length > 1 && (
                      <button
                        onClick={() => {
                          if (!confirm("Remove this location?")) return;
                          const newLocs = editAsset.locations!.filter(
                            (_, i) => i !== editLocationIndex
                          );
                          setEditAsset({ ...editAsset, locations: newLocs });
                          setEditLocationIndex(0);
                        }}
                        className="text-rose-600 hover:bg-rose-50 px-2 rounded"
                        title="Remove Location"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Selected Location Fields */}
                {editAsset.locations &&
                  editAsset.locations[editLocationIndex] && (
                    <div className="grid gap-3 md:grid-cols-2 p-1">
                      <div>
                        <label className="text-xs font-semibold text-slate-600">
                          District
                        </label>
                        <select
                          className="w-full rounded border-slate-300 text-sm"
                          value={
                            editAsset.locations[editLocationIndex].district || ""
                          }
                          onChange={(e) => {
                            const newLocs = [...editAsset.locations!];
                            newLocs[editLocationIndex] = {
                              ...newLocs[editLocationIndex],
                              district: e.target.value,
                              block: "",
                            };
                            setEditAsset({ ...editAsset, locations: newLocs });
                          }}
                        >
                          {districts.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-600">
                          Block
                        </label>
                        <select
                          className="w-full rounded border-slate-300 text-sm"
                          value={editAsset.locations[editLocationIndex].block || ""}
                          onChange={(e) => {
                            const newLocs = [...editAsset.locations!];
                            newLocs[editLocationIndex] = {
                              ...newLocs[editLocationIndex],
                              block: e.target.value,
                            };
                            setEditAsset({ ...editAsset, locations: newLocs });
                          }}
                        >
                          <option value="">Select Block</option>
                          {(blocksByDistrict[
                            editAsset.locations[editLocationIndex].district
                          ] || []).map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-xs font-semibold text-slate-600">
                          Specific Location Name
                        </label>
                        <input
                          className="w-full rounded border-slate-300 text-sm"
                          value={
                            editAsset.locations[editLocationIndex].location || ""
                          }
                          onChange={(e) => {
                            const newLocs = [...editAsset.locations!];
                            newLocs[editLocationIndex] = {
                              ...newLocs[editLocationIndex],
                              location: e.target.value,
                            };
                            setEditAsset({ ...editAsset, locations: newLocs });
                          }}
                        />
                      </div>

                      {/* Status Breakdown */}
                      <div className="md:col-span-2 border-t pt-2 mt-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">
                          Status Breakdown
                        </label>

                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {(["active", "maintenance", "inStorage"] as const).map(
                            (key) => (
                              <div key={key}>
                                <label className="text-[10px] font-bold text-slate-600 uppercase">
                                  {key}
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  className="w-full rounded border-slate-300 text-sm"
                                  value={
                                    editAsset.locations![editLocationIndex]
                                      .statusBreakdown[key]
                                  }
                                  onChange={(e) => {
                                    const newLocs = [...editAsset.locations!];
                                    newLocs[editLocationIndex].statusBreakdown[
                                      key
                                    ] = Number(e.target.value);
                                    setEditAsset({
                                      ...editAsset,
                                      quantity: undefined,
                                      locations: newLocs,
                                    });
                                  }}
                                />
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {editSuccessMessage && (
              <div className="mt-3 text-center text-sm font-semibold text-emerald-600 bg-emerald-50 py-1 rounded">
                {editSuccessMessage}
              </div>
            )}

            {/* Footer */}
            <div className="mt-4 flex justify-end">
              <button
                className="rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white"
                onClick={() => saveAsset(editAsset)}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Popup Modal - Moved to root */}
      {
        locationPopup && (
          <LocationSearchModal
            locations={locationPopup}
            onClose={() => setLocationPopup(null)}
          />
        )
      }

      <ImportModal isOpen={showImport} onClose={() => setShowImport(false)} collection="assets" onSuccess={() => { setShowImport(false); window.location.reload(); }} />
      {showScanner && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Scan QR Code</h3>
              <button onClick={() => setShowScanner(false)} className="text-slate-500 hover:text-slate-800">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl bg-slate-50 min-h-[300px]">
              <QrScannerComponent
                onScanSuccess={handleScan}
              />
            </div>

            <p className="mt-4 text-center text-[10px] text-slate-400 uppercase tracking-widest font-bold">
              AIAMS Scanner Active
            </p>
          </div>
        </div>
      )}

      {/* Movement History Modal */}
      {historyModalAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setHistoryModalAsset(null)}
        >
          <div
            className="flex h-full max-h-[85vh] w-full max-w-7xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#00133c] p-5 text-white">
              <div>
                <h3 className="text-lg font-bold">
                  {historyModalAsset.name}
                </h3>
                <p className="text-xs text-slate-300">
                  Asset ID: {historyModalAsset.id} • Category: {historyModalAsset.category}
                </p>
              </div>
              <button
                onClick={() => setHistoryModalAsset(null)}
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden flex flex-col lg:flex-row p-6 gap-6 min-h-0 bg-slate-50">
              {historyLoading ? (
                <div className="flex-1 flex items-center justify-center py-12">
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-blue-600 border-blue-200"></div>
                    <span className="text-sm font-semibold text-slate-600">Loading history...</span>
                  </div>
                </div>
              ) : historyError ? (
                <div className="flex-1 flex items-center justify-center py-12 text-rose-500 font-semibold">
                  {historyError}
                </div>
              ) : (
                <>
                  {/* Left Column: Timeline */}
                  <div className="w-full lg:w-2/5 flex flex-col bg-white rounded-xl border border-slate-200 p-5 shadow-sm min-h-0">
                    <h4 className="text-sm font-bold text-slate-800 mb-4 border-b pb-2 uppercase tracking-wide">
                      Movement Timeline Feed
                    </h4>
                    <div className="flex-1 overflow-y-auto pr-2 relative min-h-0">
                      {historyTimeline.length === 0 ? (
                        <p className="text-sm text-slate-500 py-4">No events found.</p>
                      ) : (
                        <div className="relative">
                          <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-blue-100" />
                          <div className="space-y-6">
                            {historyTimeline.map((item, idx) => (
                              <div key={idx} className="relative pl-8">
                                <span className="absolute left-[5px] top-[6px] h-2.5 w-2.5 rounded-full bg-blue-600 border-2 border-white ring-4 ring-blue-50 shadow" />
                                <div className="text-xs text-slate-400 font-semibold mb-1">
                                  {formatCreatedDate(item.time)}
                                </div>
                                <div className="text-sm font-bold text-slate-800">
                                  {item.title}
                                </div>
                                <p className="text-xs text-slate-600 mt-0.5">
                                  {item.description}
                                </p>
                                <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-slate-400 mt-1 font-medium">
                                  {item.by && <span>By: {item.by}</span>}
                                  {item.district && <span>• {item.district}</span>}
                                  {item.block && <span>• {item.block}</span>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Log Table */}
                  <div className="flex-1 flex flex-col bg-white rounded-xl border border-slate-200 p-5 shadow-sm min-h-0">
                    <h4 className="text-sm font-bold text-slate-800 mb-4 border-b pb-2 uppercase tracking-wide">
                      Tabular Log Logs
                    </h4>
                    <div className="flex-1 overflow-auto min-h-0 rounded-lg border border-slate-200">
                      <table className="min-w-full text-sm text-left">
                        <thead className="bg-slate-50 font-semibold text-slate-600 border-b">
                          <tr>
                            <th className="px-4 py-3">Date & Time</th>
                            <th className="px-4 py-3">From</th>
                            <th className="px-4 py-3">To</th>
                            <th className="px-4 py-3">Moved By</th>
                            <th className="px-4 py-3">Reason/Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {historyLog.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                                No logs available.
                              </td>
                            </tr>
                          ) : (
                            historyLog.map((row, idx) => (
                              <tr key={idx} className="hover:bg-slate-50/50 text-slate-700">
                                <td className="px-4 py-2.5 whitespace-nowrap">
                                  {formatCreatedDate(row.date)}
                                </td>
                                <td className="px-4 py-2.5">{row.from || "-"}</td>
                                <td className="px-4 py-2.5">{row.to || "-"}</td>
                                <td className="px-4 py-2.5 text-xs font-mono">{row.by || "-"}</td>
                                <td className="px-4 py-2.5">
                                  <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                                    {row.reason || "-"}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end items-center gap-2 border-t border-slate-100 bg-slate-50 p-4">
              <button
                onClick={() => setHistoryModalAsset(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Close
              </button>
              {!historyLoading && !historyError && historyLog.length > 0 && (
                <>
                  <button
                    onClick={() => downloadHistoryExcel(historyModalAsset.name, historyModalAsset.id, historyLog)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                  >
                    Export as Excel
                  </button>
                  <button
                    onClick={() => downloadHistoryPdf(historyModalAsset.name, historyModalAsset.id, historyLog)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
                  >
                    Export as PDF
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LocationSearchModal({ locations, onClose }: { locations: AssetLocation[], onClose: () => void }) {
  const [query, setQuery] = useState("");

  const filtered = locations.filter(loc =>
    (loc.district || "").toLowerCase().includes(query.toLowerCase()) ||
    (loc.block || "").toLowerCase().includes(query.toLowerCase()) ||
    (loc.location || "").toLowerCase().includes(query.toLowerCase()) ||
    String((loc.statusBreakdown?.active || 0) + (loc.statusBreakdown?.maintenance || 0) + (loc.statusBreakdown?.inStorage || 0)).includes(query)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="text-lg font-bold text-slate-800">
            All Locations
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-3 py-1 text-slate-500 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="mb-4">
          <input
            type="text"
            placeholder="Search by district, block, location or quantity..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="text-center text-slate-500 py-4">No locations found.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-slate-50 font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-2 border-b">Location</th>
                    <th className="px-4 py-2 border-b text-right">Quantity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((loc, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">{loc.district} – {loc.block}</div>
                        {loc.location && <div className="text-xs text-slate-500">{loc.location}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-700">
                        {loc.statusBreakdown.active + loc.statusBreakdown.maintenance + loc.statusBreakdown.inStorage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* <div className="pt-4 mt-2 border-t flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            Close
          </button>
        </div> */}
      </div>
    </div>
  );
}
