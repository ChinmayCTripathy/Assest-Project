"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ChatbotIcon from "./chatbot.png";

export default function AssistantChat() {
  const pathname = usePathname();

  // Hide the floating button if we are already on the chatbot page
  if (pathname === "/admin/ai-assistant/chatbot") {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4 font-sans pointer-events-none">
      <Link
        href="/admin/ai-assistant/chatbot"
        className="pointer-events-auto group relative flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-tr from-pink-500 to-rose-400 shadow-lg shadow-pink-500/30 transition-transform duration-300 hover:scale-105 active:scale-95"
      >
        <div className="animate-bounce" style={{ animationDuration: '3s' }}>
          <img
            src={ChatbotIcon.src}
            alt="AI Assistant"
            className="w-10 h-10 object-contain"
          />
        </div>
        <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></span>
      </Link>
    </div>
  );
}
