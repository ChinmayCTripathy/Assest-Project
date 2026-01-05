# Breakdown Prediction (AI)

## Overview
Breakdown Prediction uses AI pattern matching to analyze the text content of "Incident Logs". It identifies high-risk assets based on keywords (e.g., "error", "noise", "smoke") and assigns a risk score.

## Key Components

### 1. Risk Dashboard
- **Predicted Failures:** Count of assets with Critical risk (>80 score).
- **High-Risk Assets:** Count of assets with High risk (>50 score).
- **Critical Departments:** Number of departments with at least one critical asset.

### 2. AI Failure Insights Table
A detailed view of the risks:
- **Asset:** The asset name and department.
- **AI Analysis:** The specific reason for the alert (e.g., "Critical Errors", "Abnormal Physical Signs").
- **Risk Level:** Critical (Red), High (Orange), Medium (Yellow).
- **Risk Score:** 0-100 probability score.
- **Last Incident:** Date of the most recent log that contributed to this score.
- **Action:** Recommended next step (e.g., "Immediate Inspection").

## Data Source
- Analyzes `incident-logs.json`.
- Assets without incident logs are considered "Low Risk" (Score 0-10).
- Real-time analysis happens whenever the page loads.
