# AI-Enabled Asset Management System (AI-AMS) for OSMCL

A small demo showing how Odisha State Medical Corporation Limited (OSMCL) can use AI + RAG for asset tracking, inventory, maintenance planning, and chat-based insights. Built with Next.js (App Router, TypeScript), Tailwind CSS, react-chartjs-2, and Gemini (gemini-3.1-flash-lite-preview via @google/genai).

## Tech Stack
- **Framework**: Next.js 14 (App Router) + React 18 + TypeScript
- **Styling**: Tailwind CSS + Lucide Icons
- **Visualization**: React ECharts (Heatmaps), Chart.js (Trends)
- **AI/LLM**: Google Gemini 2.0 Flash (via @google/genai)
- **Search**: Local TF-IDF RAG index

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
2. `/api/chat` tokenizes the incoming query, retrieves top-matching chunks with cosine similarity, builds a grounded prompt, and calls Gemini `gemini-3.1-flash-lite-preview`.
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

## Key Features

### 1. Risk Forecasting & Analytics
- **District Heatmap**: Interactive map of Odisha showing supply chain risk levels (Green/Amber/Red).
- **Block-level Drilldown**: Click any district to see a detailed Table View of block-level risks and key facility status.
- **AI Insight**: Distributed generative AI analysis of climate, inventory, and news factors.

### 2. Unified Asset Management
- **Multi-Location Tracking**: Assets can now be tracked across multiple logical locations (Active, Maintenance, Storage) without creating duplicate records.
- **Granular Status**: Edit asset quantities by specific status (e.g., "5 Active, 2 Under Repair").
- **Smart Validation**: Auto-calculation of totals and "Changes Saved" feedback.

### 3. Medical Asset Health (Demand Forecast)
- **Predictive Maintenance**: AI analyzes usage patterns to predict failure risks.
- **Demand Forecasting**: Context-aware forecasting based on seasonal disease burden (Patient Load).

### 4. Emergency Preparedness
- **Readiness Index**: Upload preparedness reports (PDF/Docs) to calculate a "Readiness Score".
- **AI Analysis**: System extracts key insights from unstructured reports.

### 5. Start-of-Art UX
- **Glassmorphism Design**: Modern, premium UI with blur effects and smooth transitions.
- **Flippable KPI Cards**: Interactive dashboard elements for space-efficient data display.
- **Dynamic Charts**: Drilldown capabilities in Distribution charts (Category -> Item).

## Notes
- Keep `GEMINI_API_KEY` out of source control.
- Run `npm run prepare-data` whenever you change `data/docs/` or the CSV.
- The mock data uses Odisha districts and mixed categories (equipment, medicines, cold chain, non-medical).
