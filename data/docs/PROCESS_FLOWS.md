# Process Flows & Architecture Documentation

This document outlines the detailed process flows, data sources, and interaction logic for the key modules of the AI-AMS (Asset Management System).

## 1. Master Process Flow
The following diagram illustrates the complete system navigation and process logic, acting as the "Bird's Eye View" of the application architecture.

```mermaid
graph TD
    %% ==========================================
    %% GLOBAL ENTRY & NAVIGATION
    %% ==========================================
    Start((User Login)) --> Dashboard

    %% Dashboard as HUB
    subgraph Dashboard_Module["1. Admin Dashboard and Hub"]
        Dashboard["Page Load: /admin/dashboard"]
        D_Check["Check Role and Session"]
        D_API["Fetch KPIs, Charts, Recent Data"]
        D_Render["Render Dashboard UI"]

        Dashboard --> D_Check --> D_API --> D_Render
        D_Render --> Nav_Choice{"User Navigation"}
    end

    %% ==========================================
    %% ASSET MANAGEMENT BRANCH
    %% ==========================================
    subgraph Asset_Module["2. Asset Management System"]
        direction TB

        Nav_Choice -->|Asset List| AL_Load
        Nav_Choice -->|Add Asset| AA_Start
        Nav_Choice -->|Maintenance| AM_List

        %% A. Asset List
        subgraph List_Sub["A. View and Filter Assets"]
            AL_Load["Fetch List: /api/assets/admin-list"]
            AL_Action{"Filter or Export"}
            AL_Refetch["Re-fetch Data"]
            AL_CSV["Download CSV"]
            
            AL_Load --> AL_Action
            AL_Action -->|Filter| AL_Refetch --> AL_Load
            AL_Action -->|Export| AL_CSV
            AL_Action -->|Forward| AF_Init["Select Destination"]
            AF_Init --> AF_Post["POST Transfer"]
            AF_Post --> AF_Challan["Generate Challan"]
        end

        %% B. Add Asset
        subgraph Add_Sub["B. Add New Asset"]
            AA_Start["Input Form or Scan QR"] --> AA_Valid{"Validate"}
            AA_Valid -->|Success| AA_Post["POST /api/assets"]
            AA_Post --> AA_QR["Download QR"]
            AA_Post -.->|Update| AL_Load
        end

        %% D. Maintenance and AMC
        subgraph AMC_Sub["C. Maintenance & AMC"]
            AM_List["View AMC/Incident Lists"] --> AM_Action{"Action"}
            
            %% AMC Flow
            AM_Action -->|Add AMC| AM_Add["Add Contract"]
            AM_Add --> AM_Post["POST /api/maintenance"]
            AM_Action -->|Remove| AM_Del["Delete (Admin)"]
            AM_Del --> AM_Rem["DELETE /api/amc"]
            
            %% Incident Log Flow (New)
            AM_Action -->|Log Incident| IL_Modal["Incident Modal"]
            IL_Modal --> IL_Asset["Select Asset"]
            IL_Asset --> IL_Check{"AMC Valid?"}
            IL_Check -->|No| IL_Block["Block Save"]
            IL_Check -->|Yes| IL_Post["POST Log"]
        end
    end

    %% ==========================================
    %% ADVANCED MODULES (Grouped for Layout)
    %% ==========================================
    subgraph Advanced_Module["3. Advanced Operations"]
        direction TB
        Nav_Choice -->|Inventory| Inv_Dash
        Nav_Choice -->|Analytics| AI_Hub
        Nav_Choice -->|Audit| Aud_Hub

        %% Inventory
        subgraph Inv_Sub["Inventory Mgmt"]
            Inv_Dash["Stock Dashboard"] --> Inv_Act{"Ops"}
            Inv_Act -->|In/Out| Inv_Ops["Stock Ops"]
            Inv_Act -->|Alerts| Inv_Warn["View Alerts"]
        end

        %% AI Analytics
        subgraph AI_Sub["AI Analytics"]
            AI_Hub["AI Hub"] --> AI_Sel{"Select"}
            AI_Sel -->|Trend| AI_Fore["Demand/Expiry"]
            AI_Sel -->|Fraud| AI_Fraud["Fraud Detect"]
            %% Breakdown & Maintenance Prediction Hidden
        end

        %% Audit
        subgraph Audit_Sub["Audit & Reports"]
            Aud_Hub["Audit Hub"] --> Aud_Act{"Action"}
            Aud_Act -->|Logs| Aud_View["View Logs"]
            Aud_Act -->|Report| Aud_Gen["Generate PDF"]
        end
    end

    %% ==========================================
    %% ADMIN UTILITIES
    %% ==========================================
    subgraph Admin_Module["4. Admin Utilities"]
        direction TB
        Nav_Choice -->|Users| UM_View
        Nav_Choice -->|Scan| SA_Cam

        %% User Mgmt
        subgraph User_Sub["User Mgmt"]
            UM_View["View Users"] --> UM_Act{"CRUD"}
            UM_Act -->|Add/Edit| UM_Post["POST/PUT User"]
            UM_Act -->|Delete| UM_Del["DELETE User"]
        end

        %% Scan Asset
        subgraph Scan_Sub["Scanner"]
            SA_Cam["Camera Active"] --> SA_Detect["Detect QR"]
            SA_Detect --> SA_Data["Decode Data"]
        end
    end

    %% Styling
    classDef main fill:#333,stroke:#fff,stroke-width:2px,color:#fff;
    classDef action fill:#005f99,stroke:#fff,color:#fff;
    classDef api fill:#e8f5e9,stroke:#2e7d32,color:#000,stroke-dasharray: 5 5;

    class Dashboard,AL_Load,UM_View,SA_Cam,Inv_Dash,AI_Hub,Aud_Hub main;
    class Nav_Choice,AL_Action,UM_Act,AA_Valid,IL_Check,Inv_Act,AI_Sel,Aud_Act,AM_Action action;
    class AA_Post,AF_Post,AM_Post,IL_Post,UM_Post,UM_Del api;
```

## 2. Admin Dashboard Flow
**Path:** `/admin/dashboard`
*(See diagram Section 1)*

The dashboard serves as the central hub, aggregating data from multiple services to provide high-level insights.

*   **Data Sources**: `GET /api/kpis`, `GET /api/kpis/details`, `GET /api/assets/admin-list`, `GET /api/inventory/stock-dashboard`.
*   **Logic**: User role check -> Parallel data fetching -> Visualization rendering.

## 3. Asset Management Flows
*(See diagram Section 2)*

Includes specific workflows for:
*   **Asset List**: Filtering, searching, and CSV export.
*   **Add Asset**: Form submission, QR code generation, validation.
*   **Forwarding (Transfer)**: Movement of assets between blocks/districts with challan generation.
*   **Maintenance & AMC**: Tracking maintenance contracts and expiry alerts.
*   **Incident Logs**: Logging observations, warnings, or errors. **Includes AMC Expiry Validation**: If an asset's AMC is expired, incidents cannot be logged (Save disabled, visual alert shown).

## 4. Inventory, AI, and Audit Modules
*(See diagram Sections 3, 4, 5)*

*   **Inventory**: Tracks stock levels (In/Out) and generates alerts for Low Stock, Overstock, and Expiry.
*   **AI Analytics**:
    *   **Breakdown Prediction**: Uses asset age, usage, and history to predict failure probability.
    *   **Demand Forecast**: Predicts future asset requirements based on historical usage.
    *   **Fraud Detection**: Identifies anomalies in asset usage or location patterns.
*   **Audit**: Generates compliance reports and tracks all system actions (Audit Log).

## 5. User Management Flow
**Path:** `/admin/settings/user-management`
*(See diagram Section 6)*

Manages system access, roles (Admin, Auditor, Warehouse, Maintenance), and hierarchy (State, District, Block). Supported actions: Create, Read, Update, Delete (CRUD).

## 6. Scan Asset Flow
**Path:** `/admin/scan-asset`
*(See diagram Section 7)*

## 7. Risk Analysis Flow
**Path:** `/admin/analytics/risk-forecasting`

1.  **Map Load**: Fetches GeoJSON & calls `GET /api/analytics/risk-forecast`.
2.  **Visualization**: Renders District Heatmap (Green -> Red).
3.  **Interaction**: User clicks a District.
4.  **Drilldown**:
    *   Fetches `GET /api/analytics/risk-forecast/:district`.
    *   Displays Block-level Table with granular risk scores.
    *   Highlights facilities with critical stock/maintenance issues.

## 8. Emergency Preparedness Flow
**Path:** `/admin/analytics/emergency-preparedness`

1.  **Upload**: User uploads PDF Report.
2.  **Processing**: Application extracts text -> AI Analysis.
3.  **Scoring**: Calculates "Readiness Index" (0-10).
4.  **Gap Analysis**: Lists missing critical items vs requirements.


