# Demand Forecast - Prompt Engineering Strategy

The core intelligence of the system relies on a carefully engineered system prompt that injects domain-specific context.

## 1. Role Definition
The AI is instructed to act as an "Intelligent Inventory Planning AI for OSMCL". This sets the persona to be analytical, cautious, and healthcare-focused.

## 2. Context Injection (The "Knowledge Layer")
We explicitly inject a "Odisha, India Healthcare Scenario" block into the prompt. This includes:

- **Seasonal Definitions**: 
  - *Winter (Dec-Feb)*: Explicitly linked to "Fog -> Road Accidents -> Trauma Care" and "Cold -> Flu/Respiratory".
  - *Monsoon (Jun-Sep)*: Linked to vector-borne diseases (Dengue, Malaria).
- **Operational Context**: Mention of post-monsoon stability or cyclone preparedness.

**Why this matters**: The AI does not have real-time weather access. This "Knowledge Layer" forces it to hallucinate historically accurate correlations (e.g., predicting higher bandage usage in winter due to fog accidents) rather than generic random growth.

## 3. Data Injection
The combined list of assets and inventory is stringified and appended to the prompt under `**Items List**:`.
- Fields sent: `id`, `name`, `category`, `currentStock`.
- This ensures the AI makes specific predictions for *our* items, not generic medical items.

## 4. Fallback Strategy
If the AI fails to generate a response (timeout, safety filter, or parse error):
- The system catches the error in `forecastService.ts`.
- It returns a **deterministic fallback**: A flat 10% buffering increase for all items.
- The rationale is set to "AI Forecast Unavailable. Showing estimated baseline."
This ensures the UI never crashes or shows an empty screen.
