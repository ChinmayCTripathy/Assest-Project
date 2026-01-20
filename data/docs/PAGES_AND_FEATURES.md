# Pages & Features Reference

This document details the logic, data sources, and user interactions for every page in the application.

## Admin Dashboard
- **Route**: `/admin/dashboard`
- **Component**: `app/(admin)/admin/dashboard/page.tsx`
- **Data Loading**: Parallel fetching in `useEffect`.
  - `GET /api/kpis`: Summary cards (Total Assets, Inventory Value).
  - `GET /api/inventory/stock-dashboard`: Warehouse charts.
  - `GET /api/kpis/details`: Asset trend & category distribution.
- **User Actions**:
  - Filter by Time Range (dropdown).
  - Click "View Details" on cards (navigates to respective lists).
- **Role Logic**:
  - `warehouse`: Shows extra "Stock Status" bar chart.
  - `auditor`: Shows "Audit Alerts" widget.

## Asset Management

### Asset List
- **Route**: `/admin/asset-list`
- **Component**: `app/(admin)/admin/asset-list/page.tsx`
- **Data Loading**: `GET /api/assets?pageSize=500` (via component).
  - The page wrapper also loads `admin-list` for the map view, but the Table component fetches its own CSV-based data.
- **Key State**:
  - `assets`: Array of `Asset` (snake_case csv shape).
  - `search`: string (Local filtering).
- **Features**:
  - **Search**: Client-side filtering by name/district/location.
  - **Forward**: Opens `ForwardModal`. Calls `POST /api/assets/:id/forward`.
  - **Table**: Uses `AssetTable` component.

### Add Asset
- **Route**: `/admin/add-asset`
- **Component**: `app/(admin)/admin/add-asset/page.tsx`
- **Form Fields**: Name, Type, Category, Value, District, Block.
- **Submission**: `POST /api/assets/admin-list`.
- **Validation**: HTML5 required fields + Basic type checks.

### Movement History
- **Route**: `/admin/movement-history`
- **Component**: `app/(admin)/admin/movement-history/page.tsx`
- **Data Loading**: `GET /api/assets/movements/all`.
- **Display**: A Timeline view showing `From -> To` with timestamps and user attribution.

## Inventory Management

### Stock Dashboard
- **Route**: `/admin/inventory/stock-dashboard`
- **Component**: `app/(admin)/admin/inventory/stock-dashboard/page.tsx`
- **Charts**:
  - `StockStatusChart`: Bar chart (Critical vs Low vs Good).
  - `CategoryPieChart`: Recharts Pie.
- **Data**: `GET /api/inventory/stock-dashboard`.
  - **Note**: Dashboard prefers `sessionStorage` for role/level context if available.

### Warehouse Inventory
- **Route**: `/admin/inventory/warehouse-inventory`
- **Component**: `app/(admin)/admin/inventory/warehouse-inventory/page.tsx`
- **Data**: `GET /api/inventory/warehouse`.
- **Formatting**:
  - Status Pills: Critical (Red) if `qty <= min`.
  - Value: Formatted as INR.

### Stock In / Stock Out
- **Routes**: `/admin/inventory/stock-in`, `/admin/inventory/stock-out`
- **Logic**:
  - **Search Step**: User searches item by name (`GET /api/inventory/item?name=...`).
  - **Form Step**: User enters Quantity, Batch #, Expiry (for Stock In).
  - **Submit**: `POST /api/inventory/stock-in` or `stock-out`.

## Maintenance & Logs

### Incident Logs
- **Route**: `/admin/maintenance/incident-logs`
- **Component**: `app/(admin)/admin/maintenance/incident-logs/page.tsx`
- **Data**: `GET /api/maintenance/logs`.
- **Feature**: **Smart Autofill**.
  - Selecting an Asset Name triggers `GET /api/maintenance/asset-details`.
  - Automatically fills "Type", "Location", "AMC Status".
- **AI Link**: "Breakdown Prediction" button navigates to AI analysis.

### Breakdown Prediction
- **Route**: `/admin/maintenance/breakdown-prediction`
- **Component**: `app/(admin)/admin/analytics/breakdown-prediction/page.tsx`
- **Data**: `GET /api/maintenance/breakdown-prediction`.
- **Visualization**:
  - Risk Score Pill (Red/Orange/Green).
  - Reason Text (e.g. "Critical Errors spotted").

## AI Analytics Suite
Each page fetches specific AI-generated JSON.

- **Demand Forecast**: `GET /api/forecast/demand`. Visualizes predicted vs actual using `Recharts` ComposedChart.
- **Fraud Detection**: `GET /api/analytics/fraud`. Displays "Anomaly Cards" with `Resolve` button (`POST /api/audit/log`).
- **Expiry Prediction**: `GET /api/inventory/expiry-alerts`. Shows "Weeks to Waste" countdown.

### Risk Forecasting (New)
- **Route**: `/admin/analytics/risk-forecasting`
- **Docs**: `risk-forecasting-overview.md`
- **Features**: Interactive Heatmap, Block Table Drilldown.

### Emergency Preparedness (New)
- **Route**: `/admin/analytics/emergency-preparedness`
- **Docs**: `emergency-preparedness-overview.md`
- **Features**: Document Parsing, Readiness Scoring.

## Public Pages

### Public Asset View
- **Route**: `/assets`
- **Component**: `app/assets/page.tsx`
- **Data**: Calls Next.js API `/api/assets` (Reads CSV).
- **Purpose**: Field retrieval without login. Scannable via QR code.

### Public Assistant
- **Route**: `/assistant`
- **Component**: `app/assistant/page.tsx`
- **Logic**: Full-screen chat interface connecting to RAG engine.
  - Uses specific RAG types (`RagDocument`, `RetrievedChunk`).
  - No streaming; block wait for response.
