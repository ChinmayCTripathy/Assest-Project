# AI-Enabled Asset Management System (AI-AMS) for OSMCL

A small demo showing how Odisha State Medical Corporation Limited (OSMCL) can use AI + RAG for asset tracking, inventory, maintenance planning, and chat-based insights. Built with Next.js (App Router, TypeScript), Tailwind CSS, react-chartjs-2, and Gemini (gemini-2.5-flash-lite via @google/genai).

## Tech Stack
- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind CSS for styling
- react-chartjs-2 + chart.js for charts
- @google/genai for Gemini access
- Local TF-IDF RAG index over project docs and CSV assets

## Project Structure
- `app/` – pages, API routes (`/api/health`, `/api/assets`, `/api/assets/[asset_id]`, `/api/chat`), and UI components
- `lib/` – data loaders, RAG utilities, Gemini client, shared types
- `scripts/prepareData.ts` – builds `data/index.json` from docs + CSV
- `data/` – `osmcl_assets.csv` (mock assets), `docs/` (policy/guidance), `index.json` (TF-IDF index)

## Setup
1. Ensure Node.js 18+ is installed (e.g., via nvm: `nvm install 18 && nvm use 18`).
2. Install dependencies: `npm install`
2. Create `.env.local` with your API key:
   ```
   GEMINI_API_KEY=your_key_here
   ```
3. Prepare the RAG index (can be re-run after editing data/docs or CSV): `npm run prepare-data`
4. Run the app: `npm run dev`
5. Build/start for production: `npm run build && npm start`

## RAG Flow
1. `scripts/prepareData.ts` reads markdown docs and `data/osmcl_assets.csv`, converts CSV rows into sentences, chunks docs, tokenizes, and creates a TF-IDF index (`data/index.json`).
2. `/api/chat` tokenizes the incoming query, retrieves top-matching chunks with cosine similarity, builds a grounded prompt, and calls Gemini `gemini-2.5-flash-lite`.
3. Responses return `{ answer, sources }` with chunk IDs and origins.

## API Endpoints
- `GET /api/health` → `{ status: "ok" }`
- `GET /api/assets?district=&category=&status=&criticality=&page=&pageSize=` → paginated asset list from CSV
- `GET /api/assets/:asset_id` → single asset detail
- `POST /api/chat` body `{ query: string }` → RAG + Gemini answer with sources

## Example AI Queries
- "Which districts have high criticality ventilators?"
- "Show me assets nearing warranty expiry this year."
- "What is FEFO and how does AI-AMS handle medicine expiry?"
- "List assets under maintenance in Khordha."

## Notes
- Keep `GEMINI_API_KEY` out of source control.
- Run `npm run prepare-data` whenever you change `data/docs/` or the CSV.
- The mock data uses Odisha districts and mixed categories (equipment, medicines, cold chain, non-medical).
