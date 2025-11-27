"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

const commands = [
  "Show me low stock items",
  "What assets are expiring soon?",
  "Generate audit report",
  "Schedule maintenance",
  "Asset count",
];

export default function VoiceAssistantPage() {
  const [listening, setListening] = useState(false);
  const recent = [
    { text: "Show low stock items", time: "2 mins ago" },
    { text: "Asset count by category", time: "5 mins ago" },
    { text: "View expiring assets", time: "10 mins ago" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Voice Assistant" subtitle="Control your asset management with voice commands" backHref="/admin/dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <h3 className="text-lg font-semibold text-slate-900">Voice Control</h3>
          <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-10">
            <button
              onClick={() => setListening((v) => !v)}
              className={`flex h-28 w-28 items-center justify-center rounded-full text-white shadow-lg transition ${listening ? "bg-rose-600 animate-pulse" : "bg-slate-900"}`}
            >
              {listening ? "Listening..." : "Tap to speak"}
            </button>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {recent.map((r) => (
              <div key={r.text} className="rounded-xl border border-slate-100 bg-white px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{r.text}</p>
                <p className="text-xs text-emerald-600">completed • {r.time}</p>
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Available Voice Commands</h3>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              {commands.map((c) => (
                <div key={c} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">{c}</div>
              ))}
            </div>
          </Card>
          <Card className="p-4 bg-amber-50">
            <h3 className="text-lg font-semibold text-slate-900">Voice Features</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>Natural Language Processing</li>
              <li>Multilingual Support</li>
              <li>Hands-Free Operation</li>
              <li>Context-Aware</li>
            </ul>
            <div className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-800">
              <p className="font-semibold">Pro Tip:</p>
              <p>You can combine multiple commands like "Show me low stock items and generate a report" for faster operations.</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
