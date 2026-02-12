import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
type TextChunk = { id: string; text: string; source: string };

interface ProcessedChunk extends TextChunk {
  tfidf: Record<string, number>;
}

interface RagIndex {
  vocabulary: string[];
  idf: Record<string, number>;
  documents: ProcessedChunk[];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function splitIntoChunks(text: string, source: string, wordsPerChunk = 160): TextChunk[] {
  const words = text.split(/\s+/);
  const chunks: TextChunk[] = [];
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    const chunkWords = words.slice(i, i + wordsPerChunk);
    if (chunkWords.length === 0) continue;
    const id = `${source}-chunk-${chunks.length + 1}`;
    chunks.push({ id, text: chunkWords.join(" "), source });
  }
  return chunks;
}

function rowToSentence(row: Record<string, string>, index: number): TextChunk {
  const location = `${row.location_type} ${row.location_name}`.trim();
  const warranty = row.warranty_expiry_date || "N/A";
  const amc = row.amc_expiry_date || "N/A";
  const expiry = row.expiry_date || "N/A";
  const maintenance = row.last_maintenance_date || "N/A";
  const sentence = `${row.asset_name} (asset ${row.asset_id}) in ${location}, ${row.district}: ${row.quantity} ${row.unit}, status ${row.status}, criticality ${row.criticality}, warranty till ${warranty}, AMC till ${amc}, expiry ${expiry}, last maintenance ${maintenance}, funded by ${row.funding_source}, supplier ${row.supplier_name}.`;
  return { id: `asset-row-${index + 1}`, text: sentence, source: "asset_csv" };
}

function buildIndex(chunks: TextChunk[]): RagIndex {
  const df: Record<string, number> = {};
  const docTokens: string[][] = [];

  for (const chunk of chunks) {
    const tokens = tokenize(chunk.text);
    docTokens.push(tokens);
    const unique = new Set(tokens);
    unique.forEach((token) => {
      df[token] = (df[token] || 0) + 1;
    });
  }

  const totalDocs = chunks.length;
  const idf: Record<string, number> = {};
  Object.entries(df).forEach(([token, count]) => {
    idf[token] = Math.log((totalDocs + 1) / (count + 1)) + 1;
  });

  const documents = chunks.map((chunk, idx) => {
    const tokens = docTokens[idx];
    const tf: Record<string, number> = {};
    for (const token of tokens) {
      tf[token] = (tf[token] || 0) + 1;
    }
    const tfidf: Record<string, number> = {};
    Object.entries(tf).forEach(([token, count]) => {
      tfidf[token] = (count / tokens.length) * (idf[token] || 0);
    });
    return { ...chunk, tfidf };
  });

  return {
    vocabulary: Object.keys(idf),
    idf,
    documents,
  };
}

function loadDocs(): TextChunk[] {
  const docsDir = path.join(process.cwd(), "data", "docs");
  const files = fs.readdirSync(docsDir).filter((file) => file.endsWith(".md") || file.endsWith(".txt"));
  const chunks: TextChunk[] = [];

  for (const file of files) {
    const content = fs.readFileSync(path.join(docsDir, file), "utf-8");
    const chunked = splitIntoChunks(content, file.replace(/\.[^/.]+$/, ""));
    chunks.push(...chunked);
  }
  return chunks;
}

function loadCsv(): TextChunk[] {
  const csvPath = path.join(process.cwd(), "data", "osmcl_assets.csv");
  const content = fs.readFileSync(csvPath, "utf-8");
  const rows = parse(content, { columns: true, skip_empty_lines: true, trim: true }) as Record<string, string>[];
  return rows.map((row, idx) => rowToSentence(row, idx));
}

function main() {
  const docChunks = loadDocs();
  const csvChunks = loadCsv();
  const index = buildIndex([...docChunks, ...csvChunks]);
  const outPath = path.join(process.cwd(), "data", "index.json");
  fs.writeFileSync(outPath, JSON.stringify(index, null, 2));
  console.log(`Indexed ${index.documents.length} chunks into ${outPath}`);
}

main();
