# Fraud Detection - Schema & Validation

## Alert Object Structure
The AI returns a list of alerts following this strict definition:

```json
{
  "id": "generated-hash",
  "title": "Short Headline",
  "description": "Evidence-backed explanation",
  "severity": "High",
  "status": "Investigating",
  "detectedAt": "ISO Timestamp",
  "tags": ["Fraud", "Unauthorized", "Value Spike"]
}
```

## ID Determinism & Consistency
Unlike standard generative AI outputs which might vary, we enforce consistency in the **Service Layer** (`fraudService.ts`).
1. The AI generates the content.
2. The Service calculates a `MD5 Hash` of `Title + Description snippet`.
3. This Hash becomes the `id`.
4. This ID is used to check `fraud-alerts.json` for any "Resolved" status.

This ensures that the "same" fraud pattern always results in the same ID, allowing persistent tracking.

## KPI Aggregation
The schema also requests high-level KPIs (`activeAlerts`, `accuracy`) derived directly from the analysis, ensuring the dashboard numbers match the alert list.
