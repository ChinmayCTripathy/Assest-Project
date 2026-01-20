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
  - **Modal**: "Maximize" button opens large overlay view.

### `RiskHeatmap`
- **Path**: `app/(admin)/admin/analytics/risk-forecasting/RiskHeatmap.tsx` (Internal)
- **Library**: `echarts-for-react`
- **Props**:
  - `data`: Array of `{ name, value, ... }`.
  - `onDistrictClick`: Callback function.
- **Features**:
  - **VisualMap**: Maps values 0-100 to Green-Amber-Red gradient.
  - **Tooltip**: Custom formatter showing District Name and Score.

### `RiskTable`
- **Path**: `app/(admin)/admin/analytics/risk-forecasting/RiskTable.tsx`
- **Props**: `blocks`: Array of block objects.
- **Features**:
  - **Progress Bar**: Visualizes risk score.
  - **Badges**: distinct colors for Risk Levels (Critical=Red).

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
