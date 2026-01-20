> **IMPORTANT UPDATE (Jan 2026)**: This combined document serves as a historical reference. For the latest features including **Risk Forecasting**, **Emergency Preparedness**, and the **Unified Asset Model**, please refer to the specific markdown files in this directory (e.g., `risk-forecasting-overview.md`, `unified-asset-model.md`).

# Frontend Architecture

## Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts
- **State Management**: React Hooks (`useState`, `useEffect`, `useContext` via URL params)
- **HTTP Client**: Native `fetch` with `useEffect`

## Directory Structure & Routing
The application uses the Next.js App Router with Route Groups to separate authentication scopes.

```
app/
├── (admin)/                  # Secured Admin Routes
│   ├── layout.tsx            # Applies PageShell
│   └── admin/
│       ├── layout.tsx        # Internal layout (if needed)
│       ├── dashboard/        # /admin/dashboard
│       ├── asset-list/       # /admin/asset-list
│       └── ...
├── api/                      # Next.js API Routes (Proxy/Legacy)
├── assets/                   # Public /assets
├── assistant/                # Public /assistant
├── components/               # Shared UI Components
├── login/                    # /login
├── layout.tsx                # Root HTML/Body
└── page.tsx                  # Root redirect
```

## Layout Hierarchy

### 1. Root Layout (`app/layout.tsx`)
- Applies global CSS (`globals.css`).
- Defines metadata (Title, Description).
- Sets `inter` font.

### 2. Admin Shell (`app/components/AdminShell.tsx`)
- **Usage**: Wraps all pages under `app/(admin)/admin`.
- **Responsibilities**:
  - **Auth Guard**: Checks `localStorage` for `userRole` and `userEmail`. Redirects to `/login` if missing.
  - **Sidebar**: Renders `SidebarAdmin` (collapsible navigation).
  - **Topbar**: Renders `TopbarAdmin` (User profile, Notifications).
  - **Content Area**: Renders children within a responsive flex container.

### 3. Page Shell (`app/components/PageShell.tsx`)
- **Usage**: Used inside specific pages to center content.
- **Style**: `max-w-7xl mx-auto p-4`.

## System Data Flow (End-to-End)

### Authentication Flow
1. User enters Email/Password at `/login`.
2. form calls `POST /api/auth/login`.
3. On success, backend returns `{ role, level, email }`.
4. Frontend saves these to `localStorage`.
5. `useRouter().push('/admin/dashboard')`.

### Asset Creation Flow
1. User navigates to `/admin/add-asset`.
2. Fills form (Name, Type, Location).
3. `handleSubmit` calls `POST /api/assets/admin-list`.
   - Headers: `x-user-email` (from storage), `x-user-level`.
4. On 200 OK, redirects to `/admin/asset-list`.

### Chat Assistant Flow
1. User types in `/assistant` (Public) or `AssistantChat` (Admin).
2. **Component Logic**: 
   - If `NEXT_PUBLIC_BACKEND_URL` is set, calls Backend API (`/api/chat`).
   - If NOT set, calls local Next.js API (`/api/chat`).
3. **Backend API**: Connects to Python/Node backend service.
4. **Local Next.js API**: Uses `lib/geminiClient` and `lib/rag` to generate response in-process (Fallback mode).
5. **Response**: Displayed fully once generated (No streaming).

## Role & Permission Model

| Feature | Admin | Warehouse | Auditor |
| :--- | :--- | :--- | :--- |
| **Asset List** | Read/Write | Read Only (Partial) | Read Only |
| **Inventory** | Full Access | Full Access | Read Only |
| **Purchase Orders** | Full Access | **Blocked** | Read Only |
| **Audit Logs** | View All | View Own | View All |
| **Settings** | Full Access | Profile Only | Profile Only |
| **Fraud Detection** | View | Hidden | View |

**Implementation**:
- `navConfig.ts`: Defines the static menu structure (icons, labels) but NOT roles.
- `SidebarAdmin.tsx`: Contains **Hardcoded Imperative Logic** to filter menu items based on `role`.
  - Example: `if (role === "warehouse") g.items.filter(...)`.
- Backend: Enforces critical write blocks (e.g. 403 on POs for Warehouse).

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

# Component Reference

## Layout Components

### `SidebarAdmin`
- **Path**: `app/components/SidebarAdmin.tsx`
- **Props**: None (Self-contained).
- **State**:
  - `isCollapsed`: Boolean. Touches `localStorage` to persist preference.
  - `userRole`: Read from `localStorage` to filter `navConfig` items.
- **Logic**:
  - Iterates over `navConfig`.
  - Checks if `item.roles` includes `currentUserRole`.
  - Highlights active link using `usePathname()`.

### `TopbarAdmin`
- **Path**: `app/components/TopbarAdmin.tsx`
- **Props**: None.
- **Features**:
  - **Breadcrumbs**: derived by splitting `usePathname()` (e.g. `/admin/assets` -> `Home > Admin > Assets`).
  - **NotificationBell**: Polls `GET /api/audit/log` every 60s to show red badge count.
  - **User Dropdown**: Displays `userEmail` from storage. "Sign Out" clears storage and pushes `/login`.

### `AssetTable`
- **Path**: `app/components/AssetTable.tsx`
- **Props**:
  - `initialAssets`: `Asset[]` (Optional seed data).
  - `allowActions`: `boolean` (Show Edit/Forward buttons?).
- **Features**:
  - **Data Fetching**: Fetches `pageSize=500` assets from API and holds them in state.
  - **Filtering**: Performs **Client-Side Filtering** for Search, District, and Category.
  - **Column Mapping**: Uses snake_case fields (`asset_name`, `location_name`) matching the CSV source.
  - **UI**: Status coloring via `StatusPill`.

## Charts (`app/components/*`)

### `EnlargeableLineChart`
- **Props**:
  - `data`: Array of objects.
  - `xKey`: string (e.g., "date").
  - `lines`: Array of `{ key, color, name }`.
- **Behavior**:
  - Renders a small `Recharts.LineChart`.
  - "Expand" button opens a Modal with a larger version of the same chart.
  - Used in Dashboard for "Asset Trends".

### `StockDashboardCharts`
- **Props**: `data` (The full inventory summary object).
- **Behavior**:
  - Extracts `stockStatusTrend` for a Bar Chart.
  - Extracts `categoryCounts` for a Pie Chart.
  - Handles "Empty State" if data is missing.

## UI Elements

### `StatusPill`
- **Props**: `status: string`.
- **Logic**:
  - Maps common strings to colors:
    - "Active", "Good", "In Stock" -> Green.
    - "Critical", "Expired", "Broken" -> Red.
    - "Low", "Maintenance" -> Yellow.
    - Default -> Gray.
- **Usage**: Used in every table (Assets, Inventory, Logs).

### `AssistantChat`
- **Path**: `app/components/AssistantChat.tsx`
- **Props**: `mode: "full" | "widget"`.
- **Logic**:
  - If `widget`, renders a floating FAB that opens a popover.
  - Maintains `messages` array in state.
  - `handleSend` posts to `/api/chat` (or backend).
  - Appends "User" message immediately.
  - **Waits** for full JSON response (`setAnswer`) and displays markdown. (No Stream).

### `AssetDistributionChart`
- **Path**: `app/components/AssetDistributionChart.tsx`
- **Props**:
  - `assets`: `SimpleAsset[]` (Array of objects with name, type, category, status).
  - `loading`: boolean.
- **Features**:
  - **Multi-Level Sunburst/Pie**: 
    - Inner Ring: Type
    - Middle Ring: Category
    - Outer Ring: Status
  - **Interaction**: Clicking a slice highlights related segments across rings.
  - **Modal**: "Maximize" button opens large overlay view.

## Form & Input Components

### `DateInput`
- **Path**: `app/components/DateInput.tsx`
- **Props**:
  - `label`: string (Optional label text).
  - `wrapperClassName`: string (Styles for the container).
  - All standard `input` props.
- **Styling**: 
  - Removes default browser calendar picker icons (Webkit).
  - Uses a custom Lucide `Calendar` icon positioned absolute-right.

## Structure & Layout

### `PageHeader`
- **Path**: `app/components/PageHeader.tsx`
- **Props**:
  - `title`, `subtitle`: Strings.
  - `backHref`: URL string.
  - `actions`: ReactNode.
- **Logic**:
  - `backHref` acts as a fallback; if `window.history.length > 1`, it uses `router.back()`.

### `Card`
- **Path**: `app/components/Card.tsx`
- **Exports**: `Card`, `CardHeader`, `CardBody`.
- **Usage**: Standard container with `rounded-2xl`, `border`, `bg-white`, `shadow-sm`.

### `KpiStat`
- **Path**: `app/components/KpiStat.tsx`
- **Props**: `label`, `value`, `helper`, `icon`, `href`.
- **Logic**:
  - Renders as a `Link` if `href` is provided.
  - Displays a primary metric with an optional helper/trend text.

# Data Integration & Network

## Configuration
- **Environment Variable**: `NEXT_PUBLIC_BACKEND_URL`
  - Prod: `https://ai-ams-backend.onrender.com` (Example)
  - Dev: `http://localhost:4000`
- **CORS Handling**:
  - Development headers: `ngrok-skip-browser-warning: true` is attached to all fetch calls to bypass Ngrok's interstitial page during remote tunneling.

## API Client Strategy
The frontend does NOT use a centralized Axios instance. Instead, it uses a pattern of "Service Functions" or direct `fetch` inside `useEffect`.

```typescript
// Common Pattern
useEffect(() => {
  const fetchData = async () => {
    try {
      const res = await fetch(`${BACKEND}/api/resource`, {
        headers: {
          'x-user-role': localStorage.getItem('userRole') || 'admin'
          // ...other headers
        }
      });
      const data = await res.json();
      setState(data);
    } catch (e) {
      console.error(e);
    }
  };
  fetchData();
}, []);
```

## Type Definitions (`lib/types.ts`)
The project enforces strict typing on API responses.

### `Asset`
- `asset_id`: string
- `asset_name`: string
- `location_name`: string
- `status`: string
- `criticality`: string

### `InventoryItem`
- `minRequired`, `reorderPoint`, `maxLimit`: Numbers used for frontend status calculation.
- `batches`: Array of `{ batchNumber, expiryDate }`.

## Mock Data Usage
While the backend is the source of truth, `lib/mockData` is used for:
1.  **Warranty Alerts**: The breakdown of "Expiring in 30 days" is currently statically mocked in `mockData.ts` as the backend warranty logic is simple.
2.  **Calendar Events**: The `MaintenanceCalendar` uses a static list of events for UI demonstration.

## Next.js API Routes (Local Logic)
Located in `app/api/*`.
These routes are typically used for local logic or demo fallbacks:
1.  **Public Access**: `/api/assets` reads the `osmcl_assets.csv` directly using `lib/assetsData` (no backend server call).
2.  **Chat Logic**: `/api/chat` uses `lib/geminiClient` and `lib/rag` to generate answers locally if the Component decides to use it (fallback). It does NOT proxy to the backend.

