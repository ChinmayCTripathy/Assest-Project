# Demand Forecast - Schema & Validation

To ensure the AI output is consumable by our frontend code, we enforce a strict JSON schema.

## 1. Requested Schema
The prompt explicitly requests a JSON object with a specific structure. 

```json
{
  "forecasts": [
    {
      "id": "string (matches input ID)",
      "name": "string",
      "type": "Asset | Inventory",
      "category": "string",
      "currentStock": "number",
      "predictedDemand": [
        { "month": "Jan", "value": 150 },
        { "month": "Feb", "value": 140 },
        { "month": "Mar", "value": 130 }
      ],
      "rationale": "string"
    }
  ]
}
```

## 2. Validation Logic
- **JSON Parsing**: The raw text response from the AI is passed through `JSON.parse()`.
- **Error Handling**: 
  - If `JSON.parse` throws an error (e.g., the AI returned Markdown prose instead of JSON), the service catches it.
  - The error is logged to the backend console: `Failed to parse AI JSON response`.
  - The fallback logic is triggered immediately.

## 3. Frontend Type Safety
The Frontend interface `ForecastItem` matches this schema.
- `id`: Used as the React key.
- `predictedDemand`: Mapped to the bar chart height.
- `rationale`: Displayed in the insight box.

Since we control the prompt schema and the fallback data structure, the frontend is guaranteed to always receive an array of valid objects.
