# Maintenance Prediction - Schema & Validation

## Output Schema
The AI response is strictly validated against this JSON structure:

```json
{
  "summary": {
    "criticalCount": 2,
    "highCount": 5,
    "avgPredictionAccuracy": "88%",
    "potentialDowntimeSavedHours": 120
  },
  "assets": [
    {
      "id": "AST-101",
      "name": "Ventilator",
      "category": "Critical Care",
      "risk": "High",
      "probability": 75,
      "days": 14,
      "recommendation": "Check O2 sensor calibration",
      "rationale": "High humidity zone + Age > 5 years.",
      "confidence": "92%"
    }
  ]
}
```

## Handling Hallucinations
- The service maps the *original* Asset ID to the AI context.
- The AI is instructed to return the *same* ID.
- If the AI hallucinates an ID that doesn't exist, the Frontend will simply display the data as returned (since it's a prediction list), but in a stricter implementation, we could filter `assets` against the master DB.

## Fallback
If the AI fails (Rate Limit / Error), the service returns a "Safe Mode" response with 0 critical risks to prevent false panic, while logging the error server-side.
