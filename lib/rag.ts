import fs from "fs";
import path from "path";
import { RagIndex, RetrievedChunk } from "./types";

let cachedIndex: RagIndex | null = null;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function loadIndex(): RagIndex {
  if (cachedIndex) return cachedIndex;
  const indexPath = path.join(process.cwd(), "data", "index.json");
  if (!fs.existsSync(indexPath)) {
    throw new Error("RAG index missing. Run `npm run prepare-data` first.");
  }
  const content = fs.readFileSync(indexPath, "utf-8");
  cachedIndex = JSON.parse(content) as RagIndex;
  return cachedIndex;
}

function buildVector(tokens: string[], idf: Record<string, number>) {
  const tf: Record<string, number> = {};
  for (const token of tokens) {
    tf[token] = (tf[token] || 0) + 1;
  }
  const vec: Record<string, number> = {};
  for (const [token, count] of Object.entries(tf)) {
    const idfWeight = idf[token] ?? 0;
    vec[token] = (count / tokens.length) * idfWeight;
  }
  return vec;
}

function cosineSimilarity(a: Record<string, number>, b: Record<string, number>) {
  const common = Object.keys(a).filter((key) => key in b);
  let dot = 0;
  for (const key of common) {
    dot += a[key] * b[key];
  }
  const magA = Math.sqrt(Object.values(a).reduce((acc, val) => acc + val * val, 0));
  const magB = Math.sqrt(Object.values(b).reduce((acc, val) => acc + val * val, 0));
  if (magA === 0 || magB === 0) return 0;
  return dot / (magA * magB);
}

export function retrieveRelevantChunks(query: string, topK = 6): RetrievedChunk[] {
  const index = loadIndex();
  const queryTokens = tokenize(query);
  const queryVec = buildVector(queryTokens, index.idf);

  const scored = index.documents.map((doc) => ({
    ...doc,
    score: cosineSimilarity(queryVec, doc.tfidf),
  }));

  return scored
    .filter((doc) => doc.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function buildRagPrompt(query: string, chunks: RetrievedChunk[]): string {
  const context = chunks
    .map((chunk) => `- (${chunk.source}) ${chunk.text}`)
    .join("\n");

  return [
    "You are an AI assistant for OSMCL's Asset Management System.",
    "Answer using ONLY the provided context. If the context does not contain the answer, respond that the data is not available.",
    "Keep responses concise and actionable.",
    "\nContext:\n" + (context || "No relevant context found."),
    "\nUser Query:\n" + query,
  ].join("\n\n");
}
