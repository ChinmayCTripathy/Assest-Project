"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { Filter, Info, Download, X } from "lucide-react";
import { DateInput } from "@/app/components/DateInput";
import jsPDF from "jspdf";
import fs from 'fs';
import autoTable from 'jspdf-autotable';


type AuditEntry = { timestamp: string; user: string; action: string; details: string; ip: string; meta?: any };

const IST_OFFSET_MINUTES = 330;

function parseAuditTimestampMs(input: string): number | null {
  if (!input) return null;

  const parsed = Date.parse(input);
  if (!Number.isNaN(parsed)) return parsed;

  const ddmmyyyy = input.match(/^(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}):(\d{2}):(\d{2})$/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy, hh, min, ss] = ddmmyyyy;
    return (
      Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss)) - IST_OFFSET_MINUTES * 60_000
    );
  }

  const ymd = input.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (ymd) {
    const [, yyyy, mm, dd, hh, min, ss] = ymd;
    return (
      Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss)) - IST_OFFSET_MINUTES * 60_000
    );
  }

  return null;
}

function formatIstTimestampForExport(input: string): string {
  const ms = parseAuditTimestampMs(input);
  if (ms === null) return input || "—";

  const date = new Date(ms);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`;
}

function formatIstTimestampForTable(input: string): string {
  const ms = parseAuditTimestampMs(input);
  if (ms === null) return input || "—";

  const date = new Date(ms);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState("");
  const [action, setAction] = useState("");
  const [ip, setIp] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [showReport, setShowReport] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10); // default 20 entries per page

const handleDownloadPdf = () => {
  if (!selected) return;

  const doc = new jsPDF();

  let y = 15;

  // Title
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Audit Log Details", 105, y, { align: "center" });
  y += 12;

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");

  // Basic Info Box
  doc.setFillColor(249, 250, 251);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(14, y, 182, 60, 2, 2, "FD");

  y += 10;

  const startX = 20;
  const lineHeight = 8;

  doc.text(`Action: ${selected.action}`, startX, y);
  y += lineHeight;

  doc.text(`Timestamp: ${formatIstTimestampForTable(selected.timestamp)}`, startX, y);
  y += lineHeight;

  doc.text(`User: ${selected.user}`, startX, y);
  y += lineHeight;

  doc.text(`IP Address: ${selected.ip}`, startX, y);
  y += lineHeight;

  // Details Section
  doc.text("Details:", startX, y);
  y += lineHeight;

  const detailsLines = doc.splitTextToSize(selected.details, 170);
  doc.text(detailsLines, startX, y);
  y += detailsLines.length * 6 + 6;

  // Meta Section (if available)
  if (selected.meta && Object.keys(selected.meta).length > 0) {
    doc.setFontSize(12);
    doc.text("Meta Information:", startX, y);
    y += 8;

    doc.setFontSize(10);

    Object.entries(selected.meta).forEach(([key, value]) => {
      if (y > 270) {
        doc.addPage();
        y = 15;
      }

      const metaText = `${key}: ${
        Array.isArray(value)
          ? value.join(", ")
          : typeof value === "object"
          ? JSON.stringify(value)
          : String(value)
      }`;

      const metaLines = doc.splitTextToSize(metaText, 170);
      doc.text(metaLines, startX, y);
      y += metaLines.length * 6 + 4;
    });
  }

  // Save PDF with meaningful name
  const filename = `audit-log-${selected.user}-${
    formatIstTimestampForExport(selected.timestamp).replace(/[/,:\s]/g, "-")
  }.pdf`;

  doc.save(filename);
};


  // 1️⃣ Filtered entries
  const filtered = useMemo(() => {
    const searchPhrases = search
      .split(",")
      .map((phrase) => phrase.trim().toLowerCase())
      .filter((phrase) => phrase.length > 0);

    const actionList = action
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter((a) => a);

    return entries.filter((entry) => {
      const tsLocal = formatIstTimestampForTable(entry.timestamp).toLowerCase();
      const userLower = entry.user.toLowerCase();
      const actionLower = entry.action.toLowerCase();
      const detailsLower = entry.details.toLowerCase();
      const ipLower = entry.ip.toLowerCase();

      const fullText = `${userLower} ${actionLower} ${detailsLower} ${tsLocal} ${ipLower}`;

      const matchesSearch =
        searchPhrases.length === 0 ||
        searchPhrases.some((phrase) => fullText.includes(phrase));

      const matchesUser = user ? userLower.includes(user.toLowerCase().trim()) : true;

      const matchesAction = actionList.length > 0
        ? actionList.some((act) => actionLower.includes(act))
        : true;

      const matchesIp = ip ? ipLower.includes(ip.toLowerCase().trim()) : true;

      const dateVal = parseAuditTimestampMs(entry.timestamp) ?? NaN;
      const afterFrom = fromDate ? dateVal >= new Date(fromDate).getTime() : true;
      const beforeTo = toDate ? dateVal <= new Date(toDate + "T23:59:59").getTime() : true;

      return matchesSearch && matchesUser && matchesAction && matchesIp && afterFrom && beforeTo;
    });
  }, [entries, search, user, action, ip, fromDate, toDate]);

  // 2️⃣ Total pages
  const totalPages = Math.ceil(filtered.length / pageSize);

  // 3️⃣ Paginated entries
  const paginatedEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filtered.slice(startIndex, endIndex);
  }, [filtered, currentPage, pageSize]);



  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${base}/audit/log`, { headers: { "ngrok-skip-browser-warning": "true" } });
        if (!res.ok) throw new Error("Failed to load audit log");
        const data = await res.json();
        setEntries(data || []);
      } catch (err: any) {
        setError(err.message || "Failed to load audit log");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [base]);



  const handleDownloadReportPDF = () => {
    const pdf = new jsPDF("p", "mm", "a4");

    let y = 15;

    pdf.setFontSize(16);
    pdf.text("Audit Report", 14, y);
    y += 10;

    pdf.setFontSize(10);
    pdf.text(`Total Entries: ${filtered.length}`, 14, y);
    y += 10;

    filtered.forEach((entry, index) => {
      if (y > 270) {
        pdf.addPage();
        y = 15;
      }

      pdf.setFontSize(11);
      pdf.text(`${index + 1}. ${entry.action}`, 14, y);
      y += 6;

      pdf.setFontSize(9);
      pdf.text(`Timestamp: ${formatIstTimestampForTable(entry.timestamp)}`, 14, y);
      y += 5;
      pdf.text(`User: ${entry.user}`, 14, y);
      y += 5;
      pdf.text(`IP: ${entry.ip}`, 14, y);
      y += 5;

      const details = pdf.splitTextToSize(`Details: ${entry.details}`, 180);
      pdf.text(details, 14, y);
      y += details.length * 5 + 4;

      if (entry.meta && Object.keys(entry.meta).length > 0) {
        Object.entries(entry.meta).forEach(([key, value]) => {
          const metaText = `${key}: ${Array.isArray(value)
            ? value.join(", ")
            : typeof value === "object"
              ? JSON.stringify(value)
              : String(value)
            }`;

          const metaLines = pdf.splitTextToSize(metaText, 180);
          pdf.text(metaLines, 14, y);
          y += metaLines.length * 5 + 2;
        });
      }

      y += 6;
    });

    pdf.save(`audit-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  };


  const hasActiveFilters = !!(search || user || action || ip || fromDate || toDate);

  const handleClearFilters = () => {
    setSearch("");
    setUser("");
    setAction("");
    setIp("");
    setFromDate("");
    setToDate("");
  };

  const handleExportAllCSV = () => {
    const headers = ["Timestamp (IST)", "User", "Action", "Details", "IP Address"];
    const rows = filtered.map((e) => [
      formatIstTimestampForExport(e.timestamp),
      e.user,
      e.action,
      e.details,
      e.ip,
    ]);

    let csvContent = headers.join(",") + "\n";
    rows.forEach((row) => {
      const escapedRow = row.map((field) => {
        const str = String(field);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      });
      csvContent += escapedRow.join(",") + "\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSingleCSV = () => {
    if (!selected) return;

    const headers = ["Timestamp (IST)", "User", "Action", "Details", "IP Address"];
    const row = [
      formatIstTimestampForExport(selected.timestamp),
      selected.user,
      selected.action,
      selected.details,
      selected.ip,
    ];

    let csvContent = headers.join(",") + "\n";
    const escapedRow = row.map((field) => {
      const str = String(field);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    });
    csvContent += escapedRow.join(",") + "\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-entry-${selected.user}-${formatIstTimestampForExport(selected.timestamp).replace(/[/,:\s]/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Log"
        subtitle="Complete activity log for compliance and tracking"
        backHref="/admin/audit-reports/generate-report"
      />

      <div className="fixed right-6 top-20 z-30">
        <button
          onClick={() => setShowReport(true)}
          disabled={filtered.length === 0}
          className="inline-flex items-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          Generate Report
        </button>

      </div>


      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-3">
          <div className="flex flex-1 items-center gap-2">
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder='Search actions e.g. Stock in, Stock out, Report Generated'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Filter className="h-4 w-4" /> Filters
            </button>

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
              >
                <X className="h-4 w-4" />
                Clear Filters
              </button>
            )}

            <button
              onClick={handleExportAllCSV}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid gap-3 md:grid-cols-2">
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="User"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Action (comma-separated)"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            />
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="IP address"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
            />
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <DateInput label="From" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <span className="text-center text-xs font-semibold text-slate-500 sm:w-8">to</span>
              <DateInput label="To" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Activity Log ({filtered.length} entries)</h3>
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-2 whitespace-nowrap">Sl No.</th>
                  <th className="px-2 py-2">Timestamp</th>
                  <th className="px-2 py-2">User</th>
                  <th className="px-2 py-2">Action</th>
                  <th className="px-2 py-2">Details</th>
                  <th className="px-2 py-2">IP Address</th>
                  <th className="px-2 py-2 text-center">Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-4 text-center text-slate-500">
                      No log entries match your search.
                    </td>
                  </tr>
                )}
                {paginatedEntries.map((entry, index) => {
                  const tsDisplay = formatIstTimestampForTable(entry.timestamp);
                  const slNo = (currentPage - 1) * pageSize + index + 1; // calculate serial number
                  return (
                    <tr key={entry.timestamp + entry.user} className="text-slate-800 hover:bg-slate-50">
                      <td className="px-2 py-2">{slNo}</td>
                      <td className="px-2 py-2">{tsDisplay}</td>
                      <td className="px-2 py-2">{entry.user}</td>
                      <td className="px-2 py-2">{entry.action}</td>
                      <td className="px-2 py-2">{entry.details}</td>
                      <td className="px-2 py-2">{entry.ip}</td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => setSelected(entry)}
                          className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          aria-label="View details"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination Controls */}
            {/* Pagination Controls */}
            {filtered.length > pageSize && (
              <div className="mt-4 flex items-center justify-between text-sm text-slate-700">
                <div className="text-sm text-slate-700">
                  Showing{" "}
                  <span className="font-semibold">{(currentPage - 1) * pageSize + 1}</span>–
                  <span className="font-semibold">
                    {Math.min(currentPage * pageSize, filtered.length)}
                  </span>{" "}
                  of <span className="font-semibold">{filtered.length}</span> items
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="rounded border px-2 py-1 disabled:opacity-50"
                  >
                    Previous
                  </button>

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
        )}

      </Card>

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 px-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">Activity Detail</p>
                <p className="text-lg font-semibold text-slate-900">{selected.action}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PDF
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-full border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-700">
              <p><span className="font-semibold">Timestamp:</span> {formatIstTimestampForTable(selected.timestamp)}</p>
              <p><span className="font-semibold">User:</span> {selected.user}</p>
              <p><span className="font-semibold">IP:</span> {selected.ip}</p>
              <p className="rounded-lg bg-slate-50 p-3">
                <span className="font-semibold">Details:</span> {selected.details}
              </p>

              {selected.meta && Object.keys(selected.meta).length > 0 && (
                <div className="rounded-lg bg-slate-50 p-3 space-y-2">
                  <p className="font-semibold text-slate-800">Meta</p>
                  <div className="grid gap-2 md:grid-cols-2">
                    {Object.entries(selected.meta)
                      .filter(([, value]) => {
                        if (value === null || value === undefined) return false;
                        if (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0) return false;
                        if (Array.isArray(value) && value.length === 0) return false;
                        return String(value).trim() !== "";
                      })
                      .map(([key, value]) => {
                        let formatted = "";
                        if (Array.isArray(value)) formatted = value.join(", ");
                        else if (typeof value === "object") formatted = JSON.stringify(value, null, 2);
                        else formatted = String(value);

                        if (!formatted) return null;

                        return (
                          <div key={key} className="rounded-lg border border-slate-100 bg-white px-3 py-2">
                            <p className="text-xs font-semibold uppercase text-slate-500">{key}</p>
                            <p className="text-sm text-slate-800 break-words whitespace-pre-wrap">{formatted}</p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showReport && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-slate-900/40 px-4 py-6">
          <div className="mx-auto max-w-6xl rounded-2xl bg-white p-6 shadow-2xl">

            {/* Header */}
            <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Audit Report ({filtered.length})
              </h2>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadReportPDF}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                >
                  Download PDF
                </button>

                <button
                  onClick={() => setShowReport(false)}
                  className="rounded-full border border-slate-200 p-2 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>
            </div>




            {/* Report Content */}
            <div className="overflow-y-auto px-6 py-4 max-h-[calc(90vh-88px)]">
              <div className="space-y-4">
                {filtered.map((entry, index) => (
                  <div
                    key={entry.timestamp + entry.user + index}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    {/* Top Row */}
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">
                        {entry.action}
                      </p>
                      <span className="text-xs font-mono text-slate-500">
                        {formatIstTimestampForTable(entry.timestamp)}
                      </span>
                    </div>

                    {/* Basic Info */}
                    <div className="grid gap-2 text-sm text-slate-700 md:grid-cols-2">
                      <p><span className="font-semibold">User:</span> {entry.user}</p>
                      <p><span className="font-semibold">IP:</span> {entry.ip}</p>
                    </div>

                    {/* Details */}
                    <div className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-700">
                      <span className="font-semibold">Details:</span> {entry.details}
                    </div>

                    {/* Meta */}
                    {entry.meta && Object.keys(entry.meta).length > 0 && (
                      <div className="mt-3 grid gap-2 md:grid-cols-2">
                        {Object.entries(entry.meta).map(([key, value]) => (
                          <div
                            key={key}
                            className="rounded-lg border border-slate-100 bg-white px-3 py-2"
                          >
                            <p className="text-xs font-semibold uppercase text-slate-500">
                              {key}
                            </p>
                            <p className="text-sm text-slate-800 break-words whitespace-pre-wrap">
                              {Array.isArray(value)
                                ? value.join(", ")
                                : typeof value === "object"
                                  ? JSON.stringify(value, null, 2)
                                  : String(value)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}