# Expiry Prediction - Schema & Validation

## Output Schema
The AI must return a JSON object ensuring frontend stability.

```json
{
  "summary": { "critical": 5, "high": 2, "medium": 1, "low": 10 },
  "weeklyForecast": [
    { "week": "Week 1", "count": 12, "value": "₹5.2L" }
  ],
  "items": [
    {
      "id": "item-123",
      "name": "Paracetamol",
      "risk": "Critical",
      "batchInfo": "Batch B1 expires in 2 days",
      "action": "Dispatch to Cuttack Trauma Center immediately",
      "confidence": "95%"
    }
  ]
}
```

## Validation & Fallback
- **Validation**: The backend tries to parse the JSON.
- **Fallback**: If parsing fails (e.g., AI timeout or invalid format), `expiryService.ts` returns a "zero-state" object.
  - Summary: All zeros.
  - Forecast: Empty "Upcoming" placeholders.
  - This ensures the UI renders "No critical items found" instead of crashing.
