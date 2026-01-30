"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { QrCode, Camera, CameraOff, AlertCircle, RefreshCw } from "lucide-react";

// Dynamic import to avoid SSR issues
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

export default function ScanAssetPage() {
  const [isScanning, setIsScanning] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [scannedResult, setScannedResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [assetDetails, setAssetDetails] = useState<any>(null);


  const handleScan = (detectedCodes: any[]) => {
    if (detectedCodes?.length > 0) {
      const raw = detectedCodes[0].rawValue;

      const lines = raw.split("\n");

      const parsed: any = {};

      lines.forEach((line: string) => {
        const [key, ...rest] = line.split(":");
        if (!key || !rest.length) return;

        parsed[key.trim()] = rest.join(":").trim();
      });

      setAssetDetails(parsed);
      setScannedResult(raw);
      setIsScanning(false);
      setError(null);

      console.log("Parsed asset:", parsed);
    }
  };


  const handleError = (err: any) => {
    const message = err?.message || "Camera error";
    if (message.includes("Permission denied") || message.includes("denied")) {
      setError(
        "Camera access denied. Please allow camera permission in your browser settings and try again."
      );
    } else if (message.includes("not found") || message.includes("Could not find")) {
      setError("No camera found on this device.");
    } else {
      setError(message);
    }
  };

  const handleManualSearch = () => {
    if (manualCode.trim()) {
      setScannedResult(manualCode.trim());
      setError(null);
      console.log("Manual code:", manualCode.trim());
    }
  };

  const resetScanner = () => {
    setIsScanning(false);
    setError(null);
    setScannedResult(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Scan Asset"
        subtitle="Scan QR code or barcode to view asset details"
        backHref="/admin/dashboard"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Scanner Card */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-slate-900">QR/Barcode Scanner</h3>

          <div className="mt-4 relative">
            {isScanning ? (
              <div className="aspect-video overflow-hidden rounded-2xl bg-black">
                <Scanner
                  onScan={handleScan}
                  onError={handleError}
                  styles={{
                    container: { width: "100%", height: "100%" },
                    video: { objectFit: "cover" },
                  }}
                  formats={[
                    "qr_code",
                    "code_128",
                    "ean_13",
                    "ean_8",
                    "upc_a",
                    "upc_e",
                    "code_39",
                  ]}
                />
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-2xl bg-[#00133c] text-white">
                <QrCode className="h-16 w-16" />
              </div>
            )}

            {/* Enhanced Error Display */}
            {error && (
              <div className="mt-4 rounded-lg bg-red-50 p-4 border border-red-200">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-800">Camera Error</p>
                    <p className="mt-1 text-sm text-red-700">{error}</p>
                    <button
                      onClick={resetScanner}
                      className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-red-700 hover:text-red-800"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Try Again
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setIsScanning(!isScanning);
              if (!isScanning) {
                setError(null); // Clear error when starting
              }
            }}
            className="mt-4 w-full flex items-center justify-center gap-2 rounded-lg bg-[#00133c] px-4 py-3 text-sm font-semibold text-white hover:bg-[#102a63] transition"
          >
            {isScanning ? (
              <>
                <CameraOff className="h-5 w-5" />
                Stop Scanning
              </>
            ) : (
              <>
                <Camera className="h-5 w-5" />
                Start Scanning
              </>
            )}
          </button>

          <div className="mt-6">
            <p className="text-sm font-semibold text-slate-800">Or enter code manually:</p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleManualSearch()}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#00133c]"
                placeholder="Enter QR Code value"
              />
              <button
                onClick={handleManualSearch}
                className="rounded-lg bg-[#00133c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#102a63] transition"
              >
                Search
              </button>
            </div>
          </div>

          {/* Helpful Tips */}
          <div className="mt-6 text-xs text-slate-500 space-y-1">
            <p>• Use <strong>https://</strong> or <strong>localhost</strong> for camera access</p>
            <p>• Allow camera permission when prompted</p>
            <p>• Works best on mobile devices or laptops with webcam</p>
          </div>
        </Card>

        {/* Result Card */}
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          {scannedResult ? (
            <div className="w-full max-w-sm space-y-6">
              <div className="rounded-xl bg-green-50 p-6 border border-green-200">
                <p className="text-lg font-semibold text-green-800">Scan Successful!</p>
                <div className="mt-4 space-y-2 text-left text-sm text-green-900">
                  <p><strong>ID:</strong> {assetDetails?.ID}</p>
                  <p><strong>Name:</strong> {assetDetails?.Name}</p>
                  <p><strong>Type:</strong> {assetDetails?.Type}</p>
                  <p><strong>Category:</strong> {assetDetails?.Category}</p>
                  <p><strong>Value per Unit:</strong> {assetDetails?.["Value per Unit"]}</p>
                </div>

              </div>
              <p className="text-sm text-slate-600">
                Asset details will appear here once API integration is complete.
              </p>
              <button
                onClick={resetScanner}
                className="text-sm font-medium text-[#00133c] hover:underline"
              >
                Scan Another Asset
              </button>
            </div>
          ) : (
            <div>
              <QrCode className="mx-auto h-20 w-20 text-slate-300" />
              <p className="mt-6 text-lg font-medium text-slate-700">Ready to scan</p>
              <p className="mt-2 text-sm text-slate-500">
                Click "Start Scanning" or enter a code manually to begin
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}