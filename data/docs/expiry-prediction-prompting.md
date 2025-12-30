# Expiry Prediction - Prompt Engineering

## Context Strategy
The prompt injects specific "Odisha Seasonality" rules to help the AI prioritize.

```text
**Scenario Context**:
- Winter Season: Higher consumption of respiratory meds (Cough Syrup) & trauma supplies.
- General: Low consumption items with short expiry are CRITICAL risk. 
```

## Batch Analysis Instruction
The AI is explicitly asked to look at the `batches` array for each item.
- It calculates the time-to-expiry for the *earliest* batch.
- It compares this against the *total quantity*.
- **Logic**: If we have 10,000 units expiring in 5 days, that is "Critical Waste Risk". If we have 10 units expiring in 5 days, it might just be "Low Risk" (easily consumed).

## Action Recommendations
The AI is instructed to generate concise actions:
- "Redistribute to high-load districts"
- "Mark for immediate consumption"
- "Initiate return to vendor"
