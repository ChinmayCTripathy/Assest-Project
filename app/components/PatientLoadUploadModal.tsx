"use client";

import React, { useState } from "react";
import { X, Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";

interface PatientLoadUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onUploadSuccess: () => void;
}

export default function PatientLoadUploadModal({ isOpen, onClose, onUploadSuccess }: PatientLoadUploadModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [startMonth, setStartMonth] = useState("");
    const [endMonth, setEndMonth] = useState("");

    if (!isOpen) return null;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setError(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError("Please select a file.");
            return;
        }

        setIsUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("startMonth", startMonth); // Optional metadata
        formData.append("endMonth", endMonth);

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/patient-load/upload`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${localStorage.getItem("token")}`,
                },
                body: formData,
            });

            if (!res.ok) throw new Error("Upload failed. Please check the file format.");

            onUploadSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message || "An unexpected error occurred.");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-slate-800">Upload Patient Load Data</h2>
                    <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full transition">
                        <X size={20} className="text-slate-500" />
                    </button>
                </div>

                <div className="flex gap-4 mb-6">
                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wider">Start Month</label>
                        <input
                            type="month"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                            value={startMonth}
                            onChange={(e) => setStartMonth(e.target.value)}
                        />
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wider">End Month</label>
                        <input
                            type="month"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                            value={endMonth}
                            onChange={(e) => setEndMonth(e.target.value)}
                        />
                    </div>
                </div>

                <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-8 mb-6 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition duration-200 group">
                    <input
                        type="file"
                        accept=".csv, .xlsx"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={handleFileChange}
                    />

                    {file ? (
                        <div className="flex flex-col items-center animate-in fade-in zoom-in">
                            <FileText size={48} className="text-blue-500 mb-2" />
                            <p className="font-medium text-slate-700 text-sm">{file.name}</p>
                            <p className="text-xs text-slate-400 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                    ) : (
                        <>
                            <div className="p-3 bg-white rounded-full shadow-sm mb-3 group-hover:scale-110 transition duration-200">
                                <Upload size={24} className="text-blue-500" />
                            </div>
                            <p className="text-sm font-medium text-slate-700">Click to browse or drag file here</p>
                            <p className="text-xs text-slate-400 mt-1">Supported formats: CSV, XLSX</p>
                        </>
                    )}
                </div>

                {error && (
                    <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg mb-4">
                        <AlertCircle size={16} />
                        <span>{error}</span>
                    </div>
                )}

                <div className="flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={isUploading || !file}
                        className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-2"
                    >
                        {isUploading ? "Uploading..." : "Upload Data"}
                    </button>
                </div>
            </div>
        </div>
    );
}
