# Fraud Detection - System Overview

## Architecture
The Fraud Detection system is a "Gemini-First" anomaly engine that cross-references multiple data logs to find suspicious patterns.

### 1. Data Signals
The system ingests 5 distinct data streams:
- **Audit Logs**: User actions, timestamps (`audit-log.json`).
- **Purchase Orders**: Vendor, value, creator (`purchase-orders.json`).
- **Asset Movements**: Transfer history (`simple-movements.json`).
- **Stock Events**: Stock in/out logs (`warehouse-inventory.json`).
- **Assets**: Value and assignment (`simple-assets.json`).

### 2. AI Intelligence
Gemini 2.5 Flash correlates these signals to find:
- **Unknown Users**: Activity by accounts not in the official user roster.
- **Rapid Sequences**: Impossible human speeds (bots/scripts).
- **Value Spikes**: POs exceeding historical averages.
- **After-Hours**: Critical actions during non-operational windows (10 PM - 5 AM).

### 3. API & Resolution
- **Endpoint**: `GET /api/analytics/fraud`
- **Resolution**: `POST /api/analytics/fraud/resolve`
  - Uses **Deterministic ID Hashing** (Title + Content) to ensure that if an alert is resolved, it stays resolved even if the AI regenerates the analysis later.
