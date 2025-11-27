import { NextRequest, NextResponse } from "next/server";
import { generateAnswer } from "@/lib/geminiClient";
import { buildRagPrompt, retrieveRelevantChunks } from "@/lib/rag";

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query || typeof query !== "string") {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const chunks = retrieveRelevantChunks(query);
    if (chunks.length === 0) {
      return NextResponse.json({ answer: "No data available for that query.", sources: [] });
    }

    const prompt = buildRagPrompt(query, chunks);
    const answer = await generateAnswer(prompt);

    return NextResponse.json({
      answer,
      sources: chunks.map((c) => ({ id: c.id, source: c.source, score: c.score })),
    });
  } catch (error: any) {
    console.error("Chat API error", error);
    return NextResponse.json({ error: error?.message || "Unexpected error" }, { status: 500 });
  }
}
