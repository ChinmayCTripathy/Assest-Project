# Expiry Prediction - Maintenance

## Updating Risk Rules
To change how aggressive the risk classification is (e.g., extending "Critical" from 30 days to 60 days):
1. Open `src/services/expiryService.ts`.
2. Edit the Prompt `Context` section.
3. Update the definition: `Critical = Expiring < 60 days`.

## Adding Inventory Data
- The service currently reads `warehouse-inventory.json`.
- It specifically filters for items that have a non-empty `batches` array.
- If you add a new data source (e.g. SQL), ensure you map the data to the `{ id, name, batches: [...] }` structure before sending to AI.

## Token Limits
- Currently limits to **40 items** to stay within Gemini's output token limit.
- **Future Scale**: Implement pagination or batch processing (send 40 items at a time, aggregate results) if inventory grows significantly.
