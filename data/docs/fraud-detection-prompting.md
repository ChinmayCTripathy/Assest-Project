# Fraud Detection - Logic
**Status**: Rule-Based (Deterministic).
**Service**: `analyticsService.getFraudDetection()`

The system runs a set of validation rules on the Asset Registry and Incident Logs to detect anomalies.

## Detection Rules

### 1. Duplicate Asset Check
- **Logic**: Identifies assets with identical Name AND identical Location.
- **Risk**: Potential double-entry or inventory inflation.
- **Action**: Flag for "Data Cleaning".

### 2. Data Integrity Check
- **Logic**: Assets with `Value > 10,00,000` (10 Lakhs) but missing `Last Maintenance Date` or `Location`.
- **Risk**: High-value asset loss or lack of maintenance compliance.
- **Action**: "High Priority" alert.

### 3. Ghost Assets (Planned)
- **Logic**: Assets marked "Active" that have not appeared in any 'Audit Log', 'Scan Event', or 'Stock Event' for > 180 days.
- **Risk**: Theft or pilferage.

## Future AI Integration
The groundwork is laid to feed these alerts into an LLM for "Pattern Synthesis" (e.g. noticing that Duplicates happen mostly in "District X"), but currently, the generation is deterministic.
