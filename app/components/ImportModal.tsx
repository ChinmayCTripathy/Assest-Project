"use client";

import { useState, useRef } from "react";
import { X, UploadCloud, FileType, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface ImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    collection: "assets" | "inventory" | "amc";
    onSuccess?: () => void;
}

export default function ImportModal({ isOpen, onClose, collection, onSuccess }: ImportModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "success" | "error">("idle");
    const [message, setMessage] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
            setStatus("idle");
            setMessage("");
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setStatus("uploading");
        const formData = new FormData();
        formData.append("file", file);

        try {
            const token = sessionStorage.getItem("token") || localStorage.getItem("token");
            const baseUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/, "");

            setStatus("processing");
            setMessage("AI is analyzing and mapping the data...");

            const res = await fetch(`${baseUrl}/import/${collection}`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "ngrok-skip-browser-warning": "true"
                },
                body: formData
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to process the import.");
            }

            setStatus("success");
            setMessage(`Successfully imported ${data.count} records into ${collection}.`);
            if (onSuccess) {
                setTimeout(onSuccess, 2000);
            }
        } catch (err: any) {
            setStatus("error");
            setMessage(err.message || "An unexpected error occurred.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl relative">
                <button
                    onClick={onClose}
                    className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 transition-colors"
                >
                    <X className="h-6 w-6" />
                </button>

                <h2 className="text-xl font-bold text-slate-900 mb-2">
                    Import Data to {collection.charAt(0).toUpperCase() + collection.slice(1)}
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                    Upload your CSV, Excel, or XML file. Our AI will automatically map the fields and merge the data into the system.
                </p>

                <div className="space-y-6">
                    {/* Upload Area */}
                    <div
                        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors ${file ? 'border-primary/50 bg-primary/5' : 'border-slate-200 bg-slate-50 hover:border-primary/30 hover:bg-slate-100'
                            }`}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv, .xml, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, text/xml"
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            onChange={handleFileChange}
                            disabled={status === "uploading" || status === "processing"}
                        />

                        {file ? (
                            <div className="flex flex-col items-center gap-2 text-center text-slate-700">
                                <FileType className="h-10 w-10 text-primary" />
                                <span className="font-medium">{file.name}</span>
                                <span className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</span>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-3 text-center pointer-events-none">
                                <div className="rounded-full bg-white p-3 shadow-sm">
                                    <UploadCloud className="h-6 w-6 text-slate-400" />
                                </div>
                                <div className="text-sm">
                                    <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                                </div>
                                <p className="text-xs text-slate-500">CSV, Excel, or XML files up to 10MB</p>
                            </div>
                        )}
                    </div>

                    {/* Status Display */}
                    {status !== "idle" && (
                        <div className={`flex items-center gap-3 rounded-lg p-4 text-sm font-medium ${status === "uploading" || status === "processing" ? "bg-blue-50 text-blue-700" :
                            status === "success" ? "bg-emerald-50 text-emerald-700" :
                                "bg-rose-50 text-rose-700"
                            }`}>
                            {status === "uploading" || status === "processing" ? (
                                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                            ) : status === "success" ? (
                                <CheckCircle className="h-5 w-5 shrink-0" />
                            ) : (
                                <AlertCircle className="h-5 w-5 shrink-0" />
                            )}
                            <span className="flex-1">{message || (status === "uploading" ? "Uploading file..." : "Processing data...")}</span>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            onClick={onClose}
                            className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                            disabled={status === "uploading" || status === "processing"}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUpload}
                            disabled={!file || status === "uploading" || status === "processing" || status === "success"}
                            className="rounded-lg bg-indigo-600 px-6 py-2 font-bold text-white shadow-sm hover:bg-indigo-700 transition disabled:opacity-50 flex items-center gap-2"
                        >
                            {(status === "uploading" || status === "processing") ? (
                                <>Processing...</>
                            ) : status === "success" ? (
                                <>Imported</>
                            ) : (
                                <>Start Import</>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
