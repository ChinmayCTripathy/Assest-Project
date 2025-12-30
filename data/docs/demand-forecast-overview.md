# Intelligent Demand Forecast - System Overview

## Architecture
The Demand Forecast feature is a dynamic, AI-driven system designed to predict inventory needs for the Odisha State Medical Corporation (OSMCL). It operates on a retrieval-generation architecture.

### 1. Data Aggregation Layer
- **Source Files**: 
  - `simple-assets.json`: Fixed assets (Ventilators, X-Rays).
  - `warehouse-inventory.json`: Consumables and medicines (Bandages, Paracetamol).
- **Service**: `src/services/forecastService.ts`
- **Logic**: The service reads these local JSON files and combines them into a unified item list. To manage context window limits, a representative subset (top 50 items) is currently selected.

### 2. AI Integration Layer
- **Model**: Advanced AI Model (via `src/clients/geminiClient.ts`)
- **Protocol**: REST-like stateless interaction. 
- **Privacy**: No user PII is sent; only item names, categories, and stock quantities.

### 3. API Layer
- **Endpoint**: `GET /api/forecast/demand`
- **Route Handler**: `src/routes/forecast.ts`
- **Response Format**: JSON array of forecast objects including predicted values and valid rationales.

### 4. Frontend Presentation
- **Page**: `/admin/analytics/forecast`
- **Component**: `app/(admin)/admin/analytics/forecast/page.tsx`
- **Features**: 
  - On-demand generation (click "Generate Forecast").
  - Visual 3-month trend bars.
  - "Smart AI" rationale display.
  - Client-side filtering by Asset/Inventory type.
