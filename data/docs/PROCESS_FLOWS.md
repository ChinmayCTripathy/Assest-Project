# Process Flows & Architecture Documentation

This document outlines the detailed process flows, data sources, and interaction logic for the key modules of the AI-AMS (Asset Management System).

## 1. Admin Dashboard Flow
**Path:** `/admin/dashboard`

The dashboard serves as the central hub, aggregating data from multiple services to provide high-level insights.

### Data Sources
*   **KPIs**: `GET /api/kpis` (Total assets, values, inventory stats)
*   **KPI Details**: `GET /api/kpis/details` (Category distribution, trends)
*   **Recent Assets**: `GET /api/assets/admin-list` (Latest asset additions)
*   **Inventory Stats**: `GET /api/inventory/stock-dashboard` (Stock levels)

### Process Flow
1.  **Page Load**:
    *   System checks user role/level (sessionStorage).
    *   Parallel API calls are triggered to fetch KPIs, Charts, and recent data.
2.  **Data Rendering**:
    *   **KPI Cards**: Display raw counts and currency values.
    *   **Charts**:
        *   *Asset Distribution* (Pie): Visualizes assets by category.
        *   *Inventory Trends* (Line): Shows stock vs. low stock over time.
    *   **Recent Activity**: Lists the 5 most recently added assets.
3.  **User Actions**:
    *   User clicks specific cards/links (e.g., "Low Stock") -> Redirects to specific list pages with pre-applied filters is intended behavior (currently directs to general pages).

### Mermaid Diagram
```mermaid
graph TD
    User[User/Admin] -->|Access| Dashboard[Dashboard Page]
    Dashboard -->|Fetch| API_KPI[GET /kpis]
    Dashboard -->|Fetch| API_Details[GET /kpis/details]
    Dashboard -->|Fetch| API_Inv[GET /inventory/stock-dashboard]
    
    API_KPI -->|Return JSON| Dashboard
    API_Details -->|Return JSON| Dashboard
    API_Inv -->|Return JSON| Dashboard
    
    Dashboard -->|Render| UI[KPI Cards & Charts]
    
    UI -->|Click 'Asset List'| AssetPage[Asset List Page]
    UI -->|Click 'Inventory'| InvPage[Inventory Page]
```

---

## 2. Asset Management Flows

### A. Asset List & Filtering
**Path:** `/admin/asset-list`

The primary interface for viewing, searching, and managing assets.

**Data Sources**:
*   **List Data**: `GET /api/assets/admin-list`
    *   *Query Params*: `q` (search), `level`, `status`, `type`, `category`.
*   **Metadata**: `GET /api/assets/metadata` (For district/block dropdowns).

**Process Flow**:
1.  **Load**: Fetches assets based on user's authorized level (State/District/Block).
2.  **Filter/Search**:
    *   User inputs text or selects filters.
    *   `useEffect` triggers re-fetch with new query parameters.
3.  **Export**:
    *   User clicks "Export".
    *   Client converts current `filteredAssets` state to CSV blob.
    *   Browser initiates download of `asset-list-report.csv`.

### B. Add New Asset
**Path:** `/admin/add-asset`

**Process Flow**:
1.  **Input**: User fills form (Name, Type, Category, Location, Value, Quantity) OR Scans QR to autofill.
2.  **Validation**: Client-side check for required fields.
3.  **Submission**:
    *   `POST /api/assets/admin-list`
    *   Payload includes user's hierarchy level (District/Block).
4.  **QR Generation**:
    *   User clicks "Generate QR".
    *   System generates visual QR code containing Asset ID & details.
    *   User can download as PNG.

### C. Forward Asset (Transfer)
**Context**: Modal within Asset List

**Process Flow**:
1.  **Initiate**: User clicks "Forward to" on an asset row.
2.  **Select Destination**:
    *   Dropdowns populated by `metadata`.
    *   User selects target District and Block.
3.  **Confirm**:
    *   `POST /api/assets/{id}/forward`
    *   Backend updates asset location/owner.
    *   Backend generates a **Challan** record.
4.  **Completion**: User redirected to `/admin/challans` to view the transfer document.

### D. Asset Maintenance (AMC)
**Path:** `/admin/maintenance/amc-list`

**Process Flow**:
1.  **View List**: `GET /api/maintenance/amc`.
2.  **Add Contract**:
    *   User opens "Add AMC" modal.
    *   Searches for Asset (autocomplete).
    *   Fills Vendor, Cost, Dates.
    *   `POST /api/maintenance/amc`.
3.  **Expiry Check**:
    *   Front-end calculates `daysLeft`.
    *   Badges show "Expiring Soon" (<30 days) or "Expired".

### Mermaid Diagram: Asset Lifecycle
```mermaid
sequenceDiagram
    participant User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database

    %% Add Asset
    User->>FE: Fill Asset Form / Scan QR
    FE->>API: POST /assets/admin-list
    API->>DB: Insert Asset Record
    DB-->>API: Success
    API-->>FE: Asset Created

    %% View List
    User->>FE: Open Asset List
    FE->>API: GET /assets/admin-list?filters...
    API->>DB: Query Assets
    DB-->>API: Return Data
    FE-->>User: Display Table

    %% Forwarding
    User->>FE: Click "Forward" -> Select Dest
    FE->>API: POST /assets/{id}/forward
    API->>DB: Update Asset Location
    API->>DB: Create Challan Record
    DB-->>API: Success
    FE-->>User: Redirect to Challans
```

---

## 3. User Management Flow
**Path:** `/admin/settings/user-management`

Manages system access, roles, and hierarchy.

### Data Sources
*   **Users**: `GET /api/users`

### Process Flow
1.  **View Users**: Lists all users with their Roles (Admin/Auditor/etc.) and Levels (State/District/Block).
2.  **Add User**:
    *   User clicks "Add User".
    *   Fills Name, Email, Role, Level, Department.
    *   `POST /api/users`.
    *   Backend returns new user object -> List updates locally.
3.  **Edit User**:
    *   User clicks "Edit".
    *   Modifies fields (Email is ID, cannot change).
    *   `PUT /api/users/{email}`.
4.  **Delete User**:
    *   User clicks "Trash" icon.
    *   `DELETE /api/users/{email}`.

### Mermaid Diagram: User Mgmt
```mermaid
graph LR
    Admin[Admin User] -->|View| List[User List UI]
    List -->|Fetch| GetAPI[GET /users]
    
    Admin -->|Add| AddModal[Add User Form]
    AddModal -->|Submit| PostAPI[POST /users]
    PostAPI -->|Success| List
    
    Admin -->|Edit| EditModal[Edit User Form]
    EditModal -->|Save| PutAPI[PUT /users/:id]
    PutAPI -->|Success| List
    
    Admin -->|Delete| DelAction[Delete Button]
    DelAction -->|Confirm| DelAPI[DELETE /users/:id]
    DelAPI -->|Success| List
```

---

## 4. Scan Asset Flow
**Path:** `/admin/scan-asset`

*Note: Currently features a functional scanner UI with planned backend integration for data retrieval.*

**Process Flow**:
1.  **Scan**: User activates camera.
2.  **Detection**: `react-qr-scanner` library detects QR/Barcode.
3.  **Result**:
    *   Decodes raw string (e.g., JSON or Asset ID).
    *   Displays code on screen.
    *   *(Future)*: Will call `GET /api/assets/{id}` to show full details.

