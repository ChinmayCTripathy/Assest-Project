# Expiry Prediction - System Overview

## Architecture
The Expiry Prediction feature uses AI to analyze inventory batches, classify risk, and recommend actions.

### 1. Data Source
- **File**: `warehouse-inventory.json`
- **Fields Used**: 
  - `batches`: Array of `{ batchNumber, expiryDate, quantity }`.
  - `category`: Used to determine criticality (Medicine vs PPE).
  - `quantity`: Total stock level.

### 2. AI Risk Classification
Gemini 2.5 Flash analyzes the batch data against the "Odisha Context" to assign one of four risk levels:
- **Critical**: Expiring < 30 days, essential medicine.
- **High**: Expiring < 60 days, high value.
- **Medium**: Expiring < 90 days.
- **Low**: Long shelf life or fast-moving consumable.

### 3. API & Frontend
- **Endpoint**: `GET /api/expiry/prediction`
- **Service**: `src/services/expiryService.ts`
- **UI**: `/admin/ai-analytics/expiry-prediction`
  - Shows 4-week forecast summary.
  - Lists individual items with specific batch warnings and AI-suggested actions.
