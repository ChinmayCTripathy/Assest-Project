# Expiry Prediction - Logic
**Status**: Rule-Based (Deterministic).
**Service**: `inventoryService.getExpiryAlerts()`

The system calculates risk based on simple date math against `expiryDate` or `warranty_expiry_date`.

## Risk Classification Rules
```text
**Scenario Context**:
- **Critical**: Expiring in < 30 Days.
- **High**: Expiring in 30-60 Days.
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
