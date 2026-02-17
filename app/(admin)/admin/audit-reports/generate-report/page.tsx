"use client";

import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { DateInput } from "@/app/components/DateInput";
import { useState } from "react";

export default function GenerateReportPage() {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/g, "");
  const [form, setForm] = useState({
    type: "Activity",
    department: "All Departments",
    fromDate: "",
    toDate: "",
    include: [] as string[],
    filters: {},
    quickReport: null as string | null,
  });
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const generateWith = async (payload = form) => {
    setMessage(null);
    setSaving(true);
    try {
      if (!payload.fromDate || !payload.toDate) {
        setMessage("From Date and To Date are required.");
        setSaving(false);
        return;
      }
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${base}/audit/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to generate report");
      setMessage("Report generated and stored. Entry added to audit log.");
    } catch (err: any) {
      setMessage(err.message || "Failed to generate report");
    } finally {
      setSaving(false);
    }
  };
  const generate = () => generateWith(form);

  return (
    <div className="space-y-4">
      <PageHeader title="Generate Report" subtitle="Create custom reports for analysis" backHref="/admin/dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Report Configuration</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-sm font-semibold text-slate-800">Report Type *</label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                <option value="Activity">Activity</option>
                <option value="Inventory">Inventory</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Financial">Financial</option>
                <option value="Compliance">Compliance</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-800">Department</label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              >
                {[
                  "All Departments",
                  "Pharmacy",
                  "General Store",
                  "Operation Theatre (OT)",
                  "ICU",
                  "Emergency",
                  "Laboratory",
                  "Radiology / Imaging",
                  "Cardiology",
                  "Physiotherapy",
                  "Administration",
                  "Housekeeping",
                  "Biomedical Engineering",
                  "CSSD (Sterilization)",
                  "Blood Bank",
                  "Kitchen / Dietary",
                ].map((dept) => (
                  <option key={dept}>{dept}</option>
                ))}
              </select>
            </div>
            {["From Date *", "To Date *"].map((label) => (
              <div key={label}>
                <label className="text-sm font-semibold text-slate-800">{label}</label>
                <div className="mt-1">
                  <DateInput
                    placeholder="dd-mm-yyyy"
                    value={label.startsWith("From") ? form.fromDate : form.toDate}
                    onChange={(e) =>
                      setForm((f) =>
                        label.startsWith("From") ? { ...f, fromDate: e.target.value } : { ...f, toDate: e.target.value }
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-slate-800">Additional Report Data</p>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              {[
                "Executive Summary",
                "Detailed Breakdown",
                "Charts and Graphs",
                "AI Recommendations",
                "Damaged Item(s)",
                "Comparison with Last Period",
              ].map((item) => (
                <label key={item} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.include.includes(item)}
                    onChange={(e) =>
                      setForm((f) => {
                        const exists = f.include.includes(item);
                        return {
                          ...f,
                          include: exists ? f.include.filter((i) => i !== item) : [...f.include, item],
                        };
                      })
                    }
                    className="rounded border-slate-300"
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>
          {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
          <button
            onClick={generate}
            disabled={saving}
            className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Generating..." : "Generate Report"}
          </button>
        </Card>
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-slate-900">Quick Reports</h3>
          <div className="mt-3 space-y-2">
            {[
              { label: "Today's Activity Report", type: "Activity", range: 0 },
              { label: "Monthly Stock Summary", type: "Inventory", range: 30 },
              { label: "Low Stock Items", type: "Inventory", range: 14 },
              { label: "Near Expiry Report (Next 60 Days)", type: "Inventory", range: 60 },
              { label: "Asset Valuation Report", type: "Financial", range: 30 },
              { label: "Purchase vs Consumption", type: "Inventory", range: 30 },
              { label: "Department-wise Consumption", type: "Inventory", range: 30 },
              { label: "Vendor Performance Report", type: "Compliance", range: 90 },
            ].map((btn) => (
              <button
                key={btn.label}
                onClick={() => {
                  const today = new Date();
                  const from = new Date(today);
                  from.setDate(from.getDate() - btn.range);
                  const iso = (d: Date) => d.toISOString().slice(0, 10);
                  const nextForm = {
                    ...form,
                    type: btn.type,
                    fromDate: iso(from),
                    toDate: iso(today),
                    include: ["Executive Summary", "Detailed Breakdown", "Charts and Graphs"],
                    quickReport: btn.label,
                  };
                  setForm(nextForm);
                  generateWith(nextForm);
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 text-left hover:bg-slate-50"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
