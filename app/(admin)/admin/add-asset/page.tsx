import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

export default function AddAssetPage() {
  const formFields = [
    { label: "Asset Name", placeholder: "e.g., MRI Scanner", required: true },
    { label: "Asset Type", placeholder: "Select type", required: true },
    { label: "Category", placeholder: "Select category", required: true },
    { label: "Serial Number", placeholder: "Enter serial number", required: true },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Add New Asset" subtitle="Register a new asset in the system" backHref="/admin/asset-list" />
      <Card className="p-4">
        <h3 className="text-lg font-semibold text-slate-900">Basic Information</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {formFields.map((field) => (
            <div key={field.label}>
              <label className="text-sm font-semibold text-slate-800">{field.label}{field.required && " *"}</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                placeholder={field.placeholder}
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <label className="text-sm font-semibold text-slate-800">Description</label>
            <textarea className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" rows={3} placeholder="Enter asset description" />
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-slate-800">QR Code</label>
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="QR Code" />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-800">Barcode</label>
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Barcode" />
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Save Asset</button>
        </div>
      </Card>
    </div>
  );
}
