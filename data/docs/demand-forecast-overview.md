# Intelligent Demand Forecast - System Overview

## Architecture
The Demand Forecast feature is a dynamic, AI-driven system designed to predict inventory needs for the Odisha State Medical Corporation (OSMCL). It operates on a retrieval-generation architecture.

### 1. Data Aggregation Layer
- **Source Files**: 
  - `simple-assets.json`: Fixed assets (Ventilators, X-Rays).
  - `warehouse-inventory.json`: Consumables and medicines.
- **Service**: `src/services/forecastService.ts`
- **Logic**: The service aggregates assets and inventory, selects a representative subset to fit context windows, and injects "Odisha Healthcare Context" (e.g. Winter seasonality) into the prompt.

### 2. AI Integration Layer
- **Model**: Advanced AI Model (via `src/clients/geminiClient.ts`)
- **Protocol**: REST-like stateless interaction. 
- **Privacy**: No user PII is sent; only item names, stats, and seasonal context.

### 3. API Layer
- **Endpoint**: `GET /api/forecast/demand`
- **Route Handler**: `src/routes/forecast.ts`
- **Response Format**: JSON array of forecast objects `{ predictedDemand, rationale }` including valid rationales.

### 4. Frontend Presentation
- **Page**: `/admin/analytics/forecast`
- **Component**: `app/(admin)/admin/analytics/forecast/page.tsx`
- **Features**: 
  - On-demand generation (click "Generate Forecast").
  - Visual 3-month trend bars.
  - "Smart AI" rationale display.
  - Client-side filtering by Asset/Inventory type.
