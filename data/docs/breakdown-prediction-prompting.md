# Breakdown Prediction Logic (Prompting)

## Primary Strategy: AI Log Analysis
**Service**: `maintenanceService.ts` via `geminiClient`

The system sends the last 50 incident logs to Gemini Pro with the following prompt structure:

```text
Analyze the following incident logs...
Task:
1. Identify assets with recurring issues, critical errors (BSOD, Smoke, Noise).
2. Assign a risk level (low, medium, high, critical) and score (0-100).
3. Recommend specific actions (e.g. "Replace Power Unit").
```

## Fallback Strategy: Heuristic Scoring
If the AI service is unavailable, the system reverts to a keyword-based scoring model:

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
| **<= 50** | **Low/Medium** | Monitor |

## Future Gemini Integration
To switch to real Gemini API:
1. Replace the keyword matching in `maintenanceService.ts` with a `geminiClient.generateContent()` call.
2. Pass the concatenated log descriptions as context.
3. Request a JSON output matching the `Risk` interface (`{ score, risk, reason, action }`).
