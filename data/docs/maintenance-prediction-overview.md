# Maintenance Prediction - System Overview

## Architecture
The Maintenance Prediction module uses Gemini 2.5 Flash to estimate the failure probability of medical assets based on environmental factors and asset metadata.

### 1. Data Sources
- **Assets File**: `simple-assets.json` (Core metadata: ID, Name, Value, Category).
- **AMC File**: `amc-list.json` (Service coverage status, Last service date).
- **Enrichment**: The service merges these two sources before sending the data to the AI.

### 2. AI Risk Analysis
The AI analyzes the asset list against "Odisha Operational Context":
- **High Heat/Humidity**: Increases failure risk for sensitive electronics (MRI, CT).
- **Voltage Fluctuations**: Increases risk for power-dependent units without UPS.
- **Criticality**: ICU equipment is treated with stricter risk thresholds.

### 3. API & Frontend
- **Endpoint**: `GET /api/maintenance/prediction`
- **Service**: `src/services/maintenancePredictionService.ts`
- **UI**: `/admin/ai-analytics/maintenance-prediction`
  - Displays Probability vs Time-to-Failure.
  - Suggests specific actions (e.g., "Check Calibration", "Replace Filter").
