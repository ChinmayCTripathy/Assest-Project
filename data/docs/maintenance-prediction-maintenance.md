# Maintenance Prediction - Maintenance Guide

## Tuning the Model
- **Adjusting Sensitivity**: If the AI is being too alarmist (marking everything Critical), update the Prompt Context.
  - Add: *"Modern equipment is ruggedized against heat."*
  - This effectively "lowers" the perceived risk for newer assets.

## Adding Data Sources
- Currently, we use `simple-assets.json` and `amc-list.json`.
- **Future Integration**: 
  - To add IoT Sensor data (Temperature/Vibration), read the sensor logs in `maintenancePredictionService.ts`.
  - Append specific sensor readings to the `Assets Data` block in the prompt (e.g., `currentTemp: 45C`).
  - The AI will automatically factor this into the "Failure Probability".

## Performance
- The context is currently capped at **40 assets** to ensure fast response times and fit within token limits.
- For production, implement **Batching**: Send 20 assets per request, run 5 requests in parallel (or sequential), and combine the results.
