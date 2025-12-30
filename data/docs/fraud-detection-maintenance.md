# Fraud Detection - Maintenance

## Adding New Signals
To detect new types of fraud (e.g. GPS spoofing in logistics):
1. **Ingest Data**: Update `fraudService.ts` to read the new JSON log file (e.g. `gps-logs.json`).
2. **Update Snapshot**: Add this data to the `Data Snapshots` section of the prompt.
3. **Update Instructions**: Add a new numbered rule under `**CRITICAL SIGNALS TO WATCH**`.
   - Example: *"6. GPS Jumps: Distance > 100km in < 1 hour."*

## Tuning Sensitivity
- **Too Many Alerts?**: Update the prompt Context.
  - Add: *"Ignore minor value mismatches under ₹500."*
  - Add: *"Weekend transfers are allowed for 'Emergency' category assets."*

## Cleaning Up Persistence
- The "Resolved" states are stored in `src/data/fraud-alerts.json`.
- If you want to "Reset" the system for a fresh demo:
  1. Stop the server.
  2. Delete/Empty `fraud-alerts.json`.
  3. Restart. The AI will re-analyze and re-flag everything as "Investigating".
