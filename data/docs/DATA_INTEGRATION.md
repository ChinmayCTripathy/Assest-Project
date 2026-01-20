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

**Note**: Risk Forecasting and Demand Forecasting now use **Real Backend Data** (`/api/analytics/...`) derived from `riskService` and `healthService`, replacing previous mocks.

## Next.js API Routes (Local Logic)
Located in `app/api/*`.
These routes are typically used for local logic or demo fallbacks:
1.  **Public Access**: `/api/assets` reads the `osmcl_assets.csv` directly using `lib/assetsData` (no backend server call).
2.  **Chat Logic**: `/api/chat` uses `lib/geminiClient` and `lib/rag` to generate answers locally if the Component decides to use it (fallback). It does NOT proxy to the backend.
