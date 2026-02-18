"use client";

import { useEffect, useState, ChangeEvent, ReactNode } from "react";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { DateInput } from "@/app/components/DateInput";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Download } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";



type Challan = {
  id: string;
  from: { level: string; district?: string; block?: string; location?: string };
  to: { level: string; district?: string; block?: string; location?: string };
  initiatedBy: string;
  role?: string;
  remark?: string;
  status?: string;
  createdAt: string;
  lines: { assetId: string; assetName?: string; quantity: number; unit?: string; remark?: string }[];
};



export default function ChallanHistoryPage() {
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const params = useSearchParams();
  const highlightId = params.get("highlight");

  const [list, setList] = useState<Challan[]>([]);
  const [filtered, setFiltered] = useState<Challan[]>([]);
  const [selected, setSelected] = useState<Challan | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  const startItem = (currentPage - 1) * itemsPerPage + 1;

  const capitalize = (text?: string) =>
    text ? text.charAt(0).toUpperCase() + text.slice(1) : "";


  const endItem = Math.min(
    currentPage * itemsPerPage,
    filtered.length
  );

  // Add this computed value for pagination
  const paginatedData = Array.isArray(filtered)
    ? filtered.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    )
    : [];


  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, fromDate, toDate]);


  const startSerial = (currentPage - 1) * itemsPerPage + 1;



  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        const res = await fetch(`${base}/challans`, {
          headers: {
            "ngrok-skip-browser-warning": "true",
            ...(token ? { "Authorization": `Bearer ${token}` } : {})
          },
        });
        if (!res.ok) throw new Error("Failed to load challans");

        const data = await res.json();

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.data)
            ? data.data
            : [];

        setList(list);
        setFiltered(list);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (base) load();
  }, [base]);

  const fetchRealItemId = async (name: string) => {
    if (!name) return null;
    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/inventory/warehouse?q=${encodeURIComponent(name)}`, {
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const match = data.find((i: any) => i.name.toLowerCase() === name.toLowerCase()) || data[0];
          return match.id;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  };

  const handleViewDetails = async (c: Challan) => {
    setSelected(c);

    if (c.role === "Logistics" || c.remark?.toLowerCase().includes("redistribut")) {
      let updated = false;
      const newLines = await Promise.all(c.lines.map(async (line) => {
        if (line.assetId === line.assetName || line.assetId.includes(" ")) {
          const realId = await fetchRealItemId(line.assetName || "");
          if (realId && realId !== line.assetId) {
            updated = true;
            return { ...line, assetId: realId };
          }
        }
        return line;
      }));

      if (updated) {
        setSelected({ ...c, lines: newLines });
      }
    }
  };


  const exportCsv = () => {
    if (!filtered.length) return;

    const headers = [
      "Challan ID",
      "From",
      "To",
      "Initiated By",
      "Created At",
      "Asset",
      "Quantity",
      "Unit",
      "Remark",
    ];

    const rows: string[][] = [];

    filtered.forEach((c) => {
      c.lines.forEach((line) => {
        rows.push([
          c.id,
          `${c.from.level} ${c.from.district || ""} ${c.from.block || ""}`.trim(),
          `${c.to.level} ${c.to.district || ""} ${c.to.block || ""}`.trim(),
          c.initiatedBy,
          new Date(c.createdAt).toLocaleString("en-IN"),
          line.assetName || line.assetId,
          String(line.quantity),
          line.unit || "units",
          line.remark || c.remark || "",
        ]);
      });
    });

    let csvContent = headers.join(",") + "\n";

    rows.forEach((row) => {
      csvContent +=
        row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",") + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `challan-history-${new Date()
      .toISOString()
      .split("T")[0]}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadChallanPdf = (challan: Challan) => {
    const doc = new jsPDF("p", "pt", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();

    /* ================= TITLE ================= */
    const TITLE_Y = 40;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Challan Report", pageWidth / 2, TITLE_Y, { align: "center" });

    /* ================= INFO BOX ================= */
    const INFO_START_Y = TITLE_Y + 40;

    // Background box
    doc.setFillColor(245, 247, 250);
    doc.setDrawColor(220);
    doc.roundedRect(40, INFO_START_Y, pageWidth - 80, 130, 6, 6, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(40);

    // Row 1
    doc.text(`Challan ID:`, 55, INFO_START_Y + 30);
    doc.text(`${challan.id}`, 135, INFO_START_Y + 30);

    doc.text(`Date & Time:`, 320, INFO_START_Y + 30);
    doc.text(`${formatDate(challan.createdAt)}`, 410, INFO_START_Y + 30);

    // Row 2
    doc.text(
      `FROM: Block ${challan.from.district || ""} ${challan.from.block || ""}`,
      55,
      INFO_START_Y + 55
    );

    // Row 3
    doc.text(
      `TO: Block ${challan.to.district || ""} ${challan.to.block || ""}`,
      55,
      INFO_START_Y + 75
    );

    // Row 4
    doc.text(`Initiated By:`, 55, INFO_START_Y + 95);
    doc.text(`${challan.initiatedBy}`, 145, INFO_START_Y + 95);

    // Row 5
    doc.text(`Remark:`, 55, INFO_START_Y + 115);
    doc.text(`${challan.remark || "-"}`, 115, INFO_START_Y + 115);

    /* ================= ITEMS TABLE ================= */
    const TABLE_START_Y = INFO_START_Y + 160;

    const isItem = challan.role === "Logistics" || challan.remark?.toLowerCase().includes("redistribut");

    autoTable(doc, {
      startY: TABLE_START_Y,
      head: [[isItem ? "Item Name" : "Asset Name", isItem ? "Item ID" : "Asset ID", "Quantity", "Unit", "Remark"]],
      body: challan.lines.map((l) => [
        l.assetName || "Unknown Asset",
        l.assetId || "-",
        String(l.quantity),
        l.unit || "units",
        l.remark || challan.remark || "-",
      ]),
      styles: {
        fontSize: 10,
        cellPadding: 7,
      },
      headStyles: {
        fillColor: [0, 19, 60],
        textColor: 255,
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 40, right: 40 },
    });

    /* ================= SIGNATURE SECTION ================= */
    const tableEndY = (doc as any).lastAutoTable.finalY || TABLE_START_Y + 200;
    const SIGNATURE_START_Y = tableEndY + 200;

    doc.setFontSize(10);
    doc.setTextColor(40);

    // Signature boxes
    doc.rect(40, SIGNATURE_START_Y, 160, 60);
    doc.rect(220, SIGNATURE_START_Y, 160, 60);
    doc.rect(400, SIGNATURE_START_Y, 160, 60);

    // Labels
    doc.text("Authorized Signatory", 60, SIGNATURE_START_Y + 80);
    doc.text("(Sender)", 100, SIGNATURE_START_Y + 95);

    doc.text("Vehicle Driver Signature", 245, SIGNATURE_START_Y + 80);

    doc.text("Receiver Signature", 425, SIGNATURE_START_Y + 80);
    doc.text("(Store In-charge)", 410, SIGNATURE_START_Y + 95);

    /* ================= SAVE ================= */
    doc.save(`Challan_${challan.id}.pdf`);
  };


  // Combined filtering: date + search
  useEffect(() => {
    let results = list;

    // Date filter
    if (fromDate || toDate) {
      results = results.filter((c) => {
        const created = new Date(c.createdAt).getTime();
        const afterFrom = fromDate ? created >= new Date(fromDate).getTime() : true;
        const beforeTo = toDate ? created <= new Date(toDate + "T23:59:59").getTime() : true;
        return afterFrom && beforeTo;
      });
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      results = results.filter((c) => {
        const fromText = `${c.from.level} ${c.from.district || ""} ${c.from.block || ""}`.toLowerCase();
        const toText = `${c.to.level} ${c.to.district || ""} ${c.to.block || ""}`.toLowerCase();
        return (
          c.id.toLowerCase().includes(query) ||
          fromText.includes(query) ||
          toText.includes(query) ||
          c.initiatedBy.toLowerCase().includes(query)
        );
      });
    }

    setFiltered(results);
  }, [list, fromDate, toDate, searchQuery]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Challan / Receipt History"
        subtitle="All generated challans for asset movements"
        backHref="/admin/dashboard"
      />

      <Card className="p-6">
        <div className="flex flex-col gap-6">
          {/* Header: Count + Filters Button */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-lg font-semibold text-slate-900">
                {loading
                  ? "Loading challans..."
                  : `${filtered.length} challan${filtered.length !== 1 ? "s" : ""}`}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                {showFilters ? "Hide" : "Show"} Filters
              </button>

              {/* ✅ EXPORT BUTTON — ADD HERE */}
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition"
              >
                <Download className="h-4 w-4" />
                Download Excel
              </button>

            </div>
          </div>


          {/* Filters Row */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <DateInput
                label="From Date"
                value={fromDate}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setFromDate(e.target.value)}
              />
              <DateInput
                label="To Date"
                value={toDate}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setToDate(e.target.value)}
              />

              <div className="flex flex-col gap-1">

                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Search</label>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by ID, From, To, or User..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-0 focus:border-black"
                    />

                    {/* Lucide Search Icon */}
                    <Search
                      size={16}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-600 font-medium">
                  <th className="px-2 py-2">Sl No.</th>
                  <th className="px-4 py-3">Challan ID</th>
                  <th className="px-4 py-3">From</th>
                  <th className="px-4 py-3">To</th>
                  <th className="px-4 py-3">Initiated By</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {!loading &&
                  paginatedData.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-50">

                      {/* ✅ Serial Number */}
                      <td className="px-2 py-4 font-semibold text-slate-700">
                        {startSerial + idx}
                      </td>

                      <td className="px-4 py-4 font-semibold text-slate-900">
                        {c.id}
                      </td>

                      <td className="px-4 py-4 text-slate-700">
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-900">{c.from.location}</span>
                          <span className="text-xs text-slate-500">
                            {capitalize(c.from.level)}
                            {c.from.district && ` / ${c.from.district}`}
                            {c.from.block && ` / ${c.from.block}`}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-slate-700">
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-900">{c.to.location}</span>
                          <span className="text-xs text-slate-500">
                            {capitalize(c.from.level)}
                            {c.to.district && ` / ${c.to.district}`}
                            {c.to.block && ` / ${c.to.block}`}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-slate-700">
                        {c.initiatedBy}
                      </td>

                      <td className="px-4 py-4 text-slate-600">
                        {formatDate(c.createdAt)}
                      </td>

                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => handleViewDetails(c)}
                          className="rounded-lg bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      {/* Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 overflow-y-auto"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-3xl my-4"
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
          >
            <Card className="p-0 shadow-2xl bg-white rounded-2xl overflow-hidden border border-slate-100 flex flex-col">

              {/* Header */}
              <div className="bg-slate-50 px-6 py-4 flex items-center justify-between border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Challan Details
                  </p>
                  <p className="text-xl font-bold text-slate-900 mt-0.5 break-words whitespace-normal">
                    {selected.id}
                  </p>

                </div>

                <button
                  onClick={() => setSelected(null)}
                  className="rounded-full bg-white p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 border border-slate-200 transition"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Body (scrollable) */}
              <div className="p-6 overflow-y-auto overflow-x-hidden max-h-[60vh]">

                {/* Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                  <InfoBox
                    label="FROM"
                    value={`${selected.from.location ? selected.from.location + '\n' : ''}${capitalize(selected.from.level)}\n${selected.from.district || "-"}\n${selected.from.block || "-"}`}
                    icon={<div className="h-2 w-2 rounded-full bg-amber-500 mt-1.5" />}
                  />

                  <InfoBox
                    label="TO"
                    value={`${selected.to.location ? selected.to.location + '\n' : ''}${capitalize(selected.to.level)}\n${selected.to.district || "-"}\n${selected.to.block || "-"}`}
                    icon={<div className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5" />}
                  />

                  <InfoBox
                    label="INITIATED BY"
                    value={selected.initiatedBy}
                    className="md:col-span-2 lg:col-span-2 min-w-[250px]"
                  />
                  <InfoBox label="DATE & TIME" value={formatDate(selected.createdAt)} />

                  <InfoBox
                    label="REMARK"
                    value={selected.remark || "No remarks"}
                    className="md:col-span-2 lg:col-span-2"
                  />
                </div>

                {/* Items Table */}
                <div className="border rounded-xl overflow-x-hidden overflow-y-hidden">
                  <table className="w-full table-fixed text-sm">
                    <thead className="bg-[#f8fafc] text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3 text-left">
                          {(selected.role === "Logistics" || selected.remark?.toLowerCase().includes("redistribut")) ? "Item Name" : "Asset Name"}
                        </th>
                        <th className="px-5 py-3 text-left">
                          {(selected.role === "Logistics" || selected.remark?.toLowerCase().includes("redistribut")) ? "Item ID" : "Asset ID"}
                        </th>
                        <th className="px-5 py-3 text-right">Quantity</th>
                        <th className="px-5 py-3 text-left">Unit</th>
                        <th className="px-5 py-3 text-left">Line Remark</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 bg-white">
                      {selected.lines.map((l, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition">

                          {/* Asset Name */}
                          <td className="px-5 py-3.5 font-semibold text-slate-800 break-words">
                            {l.assetName || "Unknown Asset"}
                          </td>

                          {/* Asset ID */}
                          <td className="px-5 py-3.5 text-xs font-mono text-slate-500 break-words">
                            {l.assetId}
                          </td>

                          {/* Quantity */}
                          <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                            {l.quantity}
                          </td>

                          {/* Unit */}
                          <td className="px-5 py-3.5 text-slate-500">
                            {l.unit || "units"}
                          </td>

                          {/* Line Remark */}
                          <td className="px-5 py-3.5 text-slate-500 italic">
                            {l.remark || selected.remark || "-"}
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  onClick={() => downloadChallanPdf(selected)}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 transition"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
              </div>

            </Card>
          </div>
        </div>
      )}
      {!loading && filtered.length
        > itemsPerPage && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
            <div className="text-sm text-slate-700">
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

              {/* Sliding page numbers (3 max) */}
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

    </div>
  );
}

function InfoBox({ label, value, icon, className }: { label: string; value: string; icon?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-start gap-3 ${className || ""}`}>
      {icon}
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none mb-1.5">{label}</p>
        <p
          title={value}
          className="text-sm font-medium text-slate-900"
        >
          {value?.trim() || "-"}
        </p>
      </div>
    </div>
  );
}