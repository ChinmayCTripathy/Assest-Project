"use client";

import { useRef, useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";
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
import ReactMarkdown from "react-markdown";

const quickActions = [
  { label: "Show low stock items", Icon: AlertTriangle },
  { label: "View expiring AMCs", Icon: Clock3 },
  { label: "View expiring items in inventory", Icon: Layers },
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
  const getTimeString = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const generateId = () => Math.random().toString(36).substring(2, 15) + Date.now().toString(36);

  const [messages, setMessages] = useState([
    { id: generateId(), from: "bot", text: "Hello! I'm your AI Asset Management Assistant. How can I help you today?", time: getTimeString() },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recogRef = useRef<any>(null);
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMessage = { id: generateId(), from: "user" as const, text: content, time: getTimeString() };
    setMessages((prev) => [...prev, userMessage, { id: "pending", from: "bot" as const, text: "Thinking...", time: "..." }]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${base}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ query: content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      setMessages((prev) =>
        prev
          .filter((m) => m.id !== "pending")
          .concat({ id: generateId(), from: "bot" as const, text: data.answer || "No response", time: getTimeString() })
      );
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== "pending"));
      setError(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const startListening = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return;
    }
    const recog = new SpeechRecognition();
    recog.lang = "en-US";
    recog.continuous = false;
    recog.interimResults = false;
    recog.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      send(transcript);
    };
    recog.onend = () => setListening(false);
    recogRef.current = recog;
    setListening(true);
    recog.start();
  };

  const stopListening = () => {
    if (recogRef.current) {
      recogRef.current.stop();
    }
    setListening(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Assistant"
        subtitle="Chat and voice assistance for assets and inventory"
        backHref="/admin/dashboard"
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
                  <div className="flex-1 text-sm prose prose-sm max-w-none">
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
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
              onKeyDown={(e) => e.key === "Enter" && send()}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Type your message..."
            />
            <button
              onClick={() => (listening ? stopListening() : startListening())}
              className={`flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold ${listening ? "bg-rose-50 text-rose-700" : "text-slate-700"
                }`}
            >
              <Mic className="h-4 w-4" />
              {listening ? "Stop" : "Mic"}
            </button>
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
