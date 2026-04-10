import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set. Gemini calls will fail until configured.");
}

const client = new GoogleGenAI({ apiKey: apiKey || "" });

export async function generateAnswer(prompt: string): Promise<string> {
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY. Set it in your environment.");
  }

  try {
    const response = await client.models.generateContent({
      model: "gemini-3.1-flash-lite-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    // @ts-ignore: text helper available at runtime
    const text = response?.response?.text?.() ?? (response as any)?.text?.();
    return typeof text === "string" ? text : "";
  } catch (error) {
    console.error("Gemini generation failed", error);
    throw new Error("Gemini generation failed");
  }
}
