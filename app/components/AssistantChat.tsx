"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

export default function AssistantChat() {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<{ id: string; source: string; score: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setError(null);
    setLoading(true);
    setAnswer("");
    setSources([]);
    try {
      const base = process.env.NEXT_PUBLIC_BACKEND_URL || "";
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Request failed");
      }
      setAnswer(json.answer);
      setSources(json.sources || []);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="card p-4 lg:col-span-1">
        <h3 className="text-lg font-semibold text-slate-900">Ask the AI</h3>
        <p className="mt-1 text-sm text-slate-600">Gemini + RAG over docs and CSV.</p>
        <textarea
          className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          rows={6}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Which districts have high criticality ventilators?"
        />
        <button
          onClick={ask}
          disabled={loading || !query.trim()}
          className="mt-3 w-full rounded-lg bg-brand-600 px-4 py-2 text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {loading ? "Thinking..." : "Ask AI"}
        </button>
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      </div>

      <div className="card p-4 lg:col-span-2">
        <h3 className="text-lg font-semibold text-slate-900">Answer</h3>
        {!answer && !loading && <p className="mt-2 text-sm text-slate-600">Response will appear here.</p>}
        {loading && <p className="mt-2 text-sm text-slate-600">Generating response...</p>}
        {answer && (
          <div className="mt-3 text-slate-800 prose prose-sm max-w-none">
            <ReactMarkdown>{answer}</ReactMarkdown>
          </div>
        )}

        {sources.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-700">Sources</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {sources.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-brand-500" aria-hidden />
                  <span>{s.source}</span>
                  <span className="text-xs text-slate-500">score {s.score.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
