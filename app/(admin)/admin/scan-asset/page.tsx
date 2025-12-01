import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import { QrCode } from "lucide-react";

export default function ScanAssetPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Scan Asset" subtitle="Scan QR code or barcode to view asset details" backHref="/admin/dashboard" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-slate-900">QR/Barcode Scanner</h3>
          <div className="mt-4 flex h-64 items-center justify-center rounded-2xl bg-[#00133c] text-white">
            <QrCode className="h-16 w-16" />
          </div>
          <button className="mt-4 w-full rounded-lg bg-[#00133c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102a63]">Start Scanning</button>
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-800">Or enter code manually:</p>
            <div className="mt-2 flex items-center gap-2">
              <input className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Enter QR/Barcode" />
              <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-[#00133c] hover:bg-slate-50">Search</button>
            </div>
          </div>
        </Card>
        <Card className="flex items-center justify-center p-6 text-center text-slate-500">
          <div>
            <QrCode className="mx-auto h-16 w-16 text-slate-300" />
            <p className="mt-2 text-sm">No asset scanned yet</p>
            <p className="text-xs text-slate-500">Scan a QR code to view details</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
