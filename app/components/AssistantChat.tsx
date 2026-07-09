"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ChatbotIcon from "./chatbot.png";
import ReactMarkdown from "react-markdown";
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
  X,
} from "lucide-react";

type Message = {
  id: string;
  from: "bot" | "user";
  text: string;
  time: string;
};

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

export default function AssistantChat() {
  const pathname = usePathname();
  const [activeDomain, setActiveDomain] = useState<string>("medical");
  const [isOpen, setIsOpen] = useState(false);

  // Chatbot State
  const getTimeString = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const generateId = () => Math.random().toString(36).substring(2, 15) + Date.now().toString(36);

  const [messages, setMessages] = useState<Message[]>([
    { id: generateId(), from: "bot", text: "Hello! I'm your AI Asset Management Assistant. How can I help you today?", time: getTimeString() },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recogRef = useRef<any>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const backendBase = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    fetch(`${base}/settings/dataset-context`, {
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.domain) {
          setActiveDomain(data.domain);
        }
      })
      .catch((err) => console.error("Failed to load dataset context in chatbot button", err));
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        isOpen &&
        modalRef.current &&
        !modalRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Hide the floating button if we are already on the chatbot page
  if (pathname === "/admin/ai-assistant/chatbot") {
    return null;
  }

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMessage: Message = { id: generateId(), from: "user", text: content, time: getTimeString() };
    setMessages((prev) => [...prev, userMessage, { id: "pending", from: "bot", text: "Thinking...", time: "..." }]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      const res = await fetch(`${backendBase}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
          ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query: content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      setMessages((prev) =>
        prev
          .filter((m) => m.id !== "pending")
          .concat({ id: generateId(), from: "bot", text: data.answer || "No response", time: getTimeString() })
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

  const isOsmcl = activeDomain === "osmcl_v2" || activeDomain === "police";

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4 font-sans pointer-events-none">
      {/* Floating Chatbot Window (OSMCL v2 only) */}
      {isOsmcl && isOpen && (
        <div
          ref={modalRef}
          className="pointer-events-auto flex flex-col h-[75vh] max-h-[580px] w-[88vw] sm:w-[450px] md:w-[500px] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-pink-600 to-[#00133c] p-4 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-pink-300" />
              <div>
                <h4 className="text-sm font-bold">AI Assistant</h4>
                <p className="text-[10px] text-pink-200">Chat & Voice support</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-full hover:bg-white/10 text-white transition"
              aria-label="Close Chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Main Body */}
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4 min-h-0">
            {/* Quick Actions Grid */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                {quickActions.map(({ label, Icon }) => (
                  <button
                    key={label}
                    onClick={() => send(label)}
                    className="flex items-center justify-between text-left gap-2 rounded-lg border border-slate-200 bg-white p-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Icon className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    <SendHorizontal className="h-3 w-3 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation Area */}
            <div className="space-y-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Conversation</p>
              <div className="space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs shadow-sm ${
                      msg.from === "bot" ? "bg-white text-slate-800" : "ml-auto bg-pink-600 text-white"
                    }`}
                  >
                    <div className="flex items-start gap-1.5">
                      {msg.from === "bot" && <Bot className="mt-[2px] h-3.5 w-3.5 text-pink-500 shrink-0" />}
                      <div className="flex-1 text-xs prose prose-sm max-w-none text-inherit leading-relaxed">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                    </div>
                    <p className="mt-1 text-[9px] opacity-70 text-right">{msg.time}</p>
                  </div>
                ))}
                {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
              </div>
            </div>
          </div>

          {/* Input Area */}
          <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:ring-1 focus:ring-pink-500 focus:outline-none"
              placeholder="Ask me anything..."
            />
            <button
              onClick={() => (listening ? stopListening() : startListening())}
              className={`p-2 rounded-lg border border-slate-200 transition ${
                listening ? "bg-rose-50 text-rose-700" : "text-slate-700 hover:bg-slate-50"
              }`}
              title="Voice Input"
            >
              <Mic className="h-4 w-4" />
            </button>
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              className="p-2 rounded-lg bg-pink-600 hover:bg-pink-700 text-white disabled:cursor-not-allowed disabled:bg-slate-300 transition"
              title="Send Message"
            >
              <SendHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Chatbot Toggle Icon Button */}
      {isOsmcl ? (
        <button
          ref={buttonRef}
          onClick={() => setIsOpen((prev) => !prev)}
          className="pointer-events-auto group relative flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-tr from-pink-600 to-[#00133c] shadow-lg shadow-pink-600/30 transition hover:scale-105 active:scale-95"
          aria-label="Toggle AI Assistant Chat"
        >
          <div className="animate-bounce" style={{ animationDuration: '3s' }}>
            <img
              src={ChatbotIcon.src}
              alt="AI Assistant"
              className="w-16 h-16 object-contain"
            />
          </div>
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></span>
        </button>
      ) : (
        <Link
          href="/admin/ai-assistant/chatbot"
          className="pointer-events-auto group relative flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-tr from-pink-500 to-rose-400 shadow-lg shadow-pink-500/30 transition-transform duration-300 hover:scale-105 active:scale-95"
        >
          <div className="animate-bounce" style={{ animationDuration: '3s' }}>
            <img
              src={ChatbotIcon.src}
              alt="AI Assistant"
              className="w-16 h-16 object-contain"
            />
          </div>
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></span>
        </Link>
      )}
    </div>
  );
}
