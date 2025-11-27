"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Clock3,
  FileText,
  Layers,
  MessageSquare,
  Mic,
  SendHorizontal,
  Sparkles,
  Wrench,
} from "lucide-react";

const quickActions = [
  { label: "Show low stock items", Icon: AlertTriangle },
  { label: "View expiring assets", Icon: Clock3 },
  { label: "Asset count by category", Icon: Layers },
  { label: "Recent audit reports", Icon: FileText },
  { label: "Pending maintenance tasks", Icon: Wrench },
];

const featureList = [
  { label: "Real-time asset information", Icon: Sparkles },
  { label: "Predictive analytics", Icon: Sparkles },
  { label: "Natural language queries", Icon: Sparkles },
  { label: "Automated report generation", Icon: Sparkles },
];

export default function ChatbotPage() {
  const [messages, setMessages] = useState([
    { id: crypto.randomUUID(), from: "bot", text: "Hello! I'm your AI Asset Management Assistant. How can I help you today?", time: "05:09 PM" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMessage = { id: crypto.randomUUID(), from: "user" as const, text: content, time: "Now" };
    setMessages((prev) => [...prev, userMessage, { id: "pending", from: "bot" as const, text: "Thinking...", time: "..." }]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      setMessages((prev) =>
        prev
          .filter((m) => m.id !== "pending")
          .concat({ id: crypto.randomUUID(), from: "bot" as const, text: data.answer || "No response", time: "Now" })
      );
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== "pending"));
      setError(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Assistant"
        subtitle="Chat and voice assistance for assets and inventory"
        backHref="/admin/dashboard"
        actions={
          <Link
            href="/admin/ai-assistant/voice-assistant"
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Mic className="h-4 w-4" />
            Voice Assistant
          </Link>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-orange-500" />
            <h3 className="text-lg font-semibold text-slate-900">Chat Assistant</h3>
          </div>
          <div className="mt-3 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3" style={{ minHeight: 300 }}>
            {messages.map((msg) => (
              <div key={msg.id} className={`max-w-xl rounded-xl px-3 py-2 text-sm ${msg.from === "bot" ? "bg-white text-slate-800" : "ml-auto bg-blue-600 text-white"}`}>
                <div className="flex items-start gap-2">
                  {msg.from === "bot" && <Bot className="mt-[2px] h-4 w-4 text-orange-500" />}
                  <p className="flex-1">{msg.text}</p>
                </div>
                <p className="mt-1 text-[10px] opacity-70">{msg.time}</p>
              </div>
            ))}
            {error && <p className="text-sm text-rose-600">{error}</p>}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Type your message..."
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <span className="hidden sm:inline">Send</span>
              <SendHorizontal className="h-4 w-4" />
            </button>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              {quickActions.map(({ label, Icon }) => (
                <button
                  key={label}
                  onClick={() => send(label)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-orange-500" />
                    {label}
                  </span>
                  <SendHorizontal className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-4 bg-amber-50">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-orange-500" />
              <h3 className="text-lg font-semibold text-slate-900">AI Features</h3>
            </div>
            <ul className="mt-2 space-y-2 text-sm text-slate-700">
              {featureList.map(({ label, Icon }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-orange-500" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
