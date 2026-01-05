# Breakdown Prediction Logic (Prompting)

Since this module simulates Gemini 2.5 Flash behavior for development, the "Prompting" is implemented as a keyword-based heuristic analysis of the `incident-logs.json`.

## Analysis Logic

The system scans the `description` and `incidentType` fields of recent logs for an asset.

### Scoring Model
Base Score: **10**

| Trigger Keywords | Score Impact | Reason Generated |
| :--- | :--- | :--- |
| `error`, `failure`, `bsod`, `crash` | **+40** | "Critical Errors" |
| `noise`, `sound`, `vibration`, `smell` | **+30** | "Abnormal Physical Signs" |
| `warning`, `alert` | **+20** | "System Warnings" |

### Risk Thresholds

| Total Score | Risk Level | Action |
| :--- | :--- | :--- |
| **> 80** | **Critical** | Immediate Inspection Required |
| **> 50** | **High** | Schedule Maintenance |
| **> 30** | **Medium** | Check Logs |
| **<= 30** | **Low** | Monitor |

## Future Gemini Integration
To switch to real Gemini API:
1. Replace the keyword matching in `maintenanceService.ts` with a `geminiClient.generateContent()` call.
2. Pass the concatenated log descriptions as context.
3. Request a JSON output matching the `Risk` interface (`{ score, risk, reason, action }`).
