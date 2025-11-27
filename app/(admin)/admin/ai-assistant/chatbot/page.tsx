"use client";

import { useState } from "react";
import { Card } from "@/app/components/Card";
import PageHeader from "@/app/components/PageHeader";

const quickActions = [
  "Show low stock items",
  "View expiring assets",
  "Asset count by category",
  "Recent audit reports",
  "Pending maintenance tasks",
];

export default function ChatbotPage() {
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hello! I'm your AI Asset Management Assistant. How can I help you today?", time: "05:09 PM" },
  ]);
  const [input, setInput] = useState("");

  const send = (text?: string) => {
    const content = text || input;
    if (!content) return;
    setMessages((prev) => [...prev, { from: "user", text: content, time: "Now" }, { from: "bot", text: "(Mock response) Here's what I found in the mock data.", time: "Now" }]);
    setInput("");
  };

  return (
    <div className="space-y-4">
      <PageHeader title="AI Chatbot Assistant" subtitle="Get instant answers and assistance" backHref="/admin/dashboard" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-lg font-semibold text-slate-900">Chat Assistant</h3>
          <div className="mt-3 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3" style={{ minHeight: 300 }}>
            {messages.map((msg, idx) => (
              <div key={idx} className={`max-w-xl rounded-xl px-3 py-2 text-sm ${msg.from === "bot" ? "bg-white text-slate-800" : "ml-auto bg-blue-600 text-white"}`}>
                <p>{msg.text}</p>
                <p className="mt-1 text-[10px] opacity-70">{msg.time}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Type your message..."
            />
            <button onClick={() => send()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Send</button>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold text-slate-900">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              {quickActions.map((action) => (
                <button
                  key={action}
                  onClick={() => send(action)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {action}
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-4 bg-amber-50">
            <h3 className="text-lg font-semibold text-slate-900">AI Features</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>Real-time asset information</li>
              <li>Predictive analytics</li>
              <li>Natural language queries</li>
              <li>Automated report generation</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
