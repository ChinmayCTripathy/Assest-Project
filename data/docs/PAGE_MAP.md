# Page Map

## Admin Module (`/admin/*`)

### Dashboard
- **`/admin/dashboard`**: Main command center.
  - **Widgets**: KPI Cards, Asset Trend, Category Distribution.
  - **Integrations**: Fetches `/api/kpis`, `/api/inventory/stock-dashboard`.
  - **Role View**: Adapts for Warehouse (more inventory charts) vs Auditor (read-only).

### Asset Management
- **`/admin/asset-list`**: The master registry table (`SimpleAssets`).
  - **Features**: Search, Filter, Add Asset Modal, Forward Asset Modal, Edit Asset.
  - **Data**: `/api/assets/admin-list`.
- **`/admin/add-asset`**: Full-page form for new asset entry (writes to `SimpleAssets`).
- **`/admin/movement-history`**: Unified timeline of all asset transfers.
- **`/admin/scan-asset`**: Placeholder for QR/Barcode scanning integration.

### Inventory
- **`/admin/inventory/stock-dashboard`**: Visual analytics for warehouse stock.
- **`/admin/inventory/warehouse-inventory`**: Tabular view of all consumables (`WarehouseInventory`).
- **`/admin/inventory/stock-in`**: Form to receive goods (Invoice/Challan entry).
- **`/admin/inventory/stock-out`**: Form to issue goods (Dept request).
- **`/admin/inventory/low-stock-alerts`**: Auto-generated list of items below `minRequired`.
- **`/admin/inventory/overstock-alerts`**: Items exceeding `maxLimit`.
- **`/admin/inventory/expiry-alerts`**: Batch-level expiry tracking.

### Maintenance
- **`/admin/maintenance/amc-list`**: Contract management (Start/End dates, Vendor).
- **`/admin/maintenance/schedule-service`**: Calendar/Form to book maintenance.
- **`/admin/maintenance/warranty-alerts`**: Items nearing warranty expiration.
- **`/admin/maintenance/breakdown-prediction`**: **AI Feature**. Shows risk analysis from Incident Logs.
- **`/admin/maintenance/incident-logs`**: Unstructured log entry & history.

### AI Analytics
- **`/admin/analytics/insights`**: High-level AI summary dashboard.
- **`/admin/analytics/risk-forecasting`**: **New**. Geospatial Risk Heatmap & Facilty Drilldown.
- **`/admin/analytics/demand-forecast`**: **New**. AI-predicted asset demand vs seasonal load.
- **`/admin/analytics/maintenance-prediction`**: **AI Feature**. Predicted Maintenance Due (Rule-Based).
- **`/admin/analytics/breakdown-prediction`**: **AI Feature**. Failure Probability Analysis (AI-Based).
- **`/admin/analytics/emergency-preparedness`**: **New**. Document parsing & Readiness Index.
- **`/admin/ai-analytics/expiry-prediction`**: **AI Feature**. Batch risk classification.
- **`/admin/ai-analytics/fraud-detection`**: **AI Feature**. Anomaly detection in logs.

## Settings
- **`/admin/settings/user-management`**: Create/Edit users & roles.
- **`/admin/settings/profile-settings`**: Password change & personal details.

## Public Pages
- **`/assets`**: Public registry view.
- **`/assistant`**: Standalone AI Chat interface.
