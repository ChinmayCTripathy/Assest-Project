# Maintenance Prediction - System Overview

## Architecture
The Maintenance Prediction module uses Gemini 2.5 Flash to estimate the failure probability of medical assets based on environmental factors and asset metadata.

### 1. Data Sources
- **Assets File**: `simple-assets.json` (Core metadata: ID, Name, Value, Category).
- **AMC File**: `amc-list.json` (Service coverage status, Last service date).
- **Enrichment**: The service merges these two sources before sending the data to the AI.

### 2. AI Risk Analysis
The AI analyzes the asset list against "Odisha Operational Context" with specific constraint logic:
- **Climate Context (Indirect Only)**: High heat or humidity are treated as *indirect* factors (e.g., they do NOT directly cause indoor failure).
- **Indirect Drivers**:
  - **Workload Stress**: Heatwaves may increase patient load, causing higher usage stress.
  - **Power Stability**: Storms/Monsoons may cause voltage fluctuations affecting sensitive electronics.
- **Impact Limits**:
  - **Electronics/Critical**: Climate context is capped at a **Max 15% impact** on the failure probability.
  - **Non-Electronics**: Weather impact is set to 0%.

### 3. API & Frontend
- **Endpoint**: `GET /api/maintenance/prediction`
- **Service**: `src/services/maintenancePredictionService.ts`
- **UI**: `/admin/ai-analytics/maintenance-prediction`
  - Displays Probability vs Time-to-Failure.
  - Suggests specific actions (e.g., "Check Calibration", "Replace Filter").
