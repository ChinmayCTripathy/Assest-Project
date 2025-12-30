# Demand Forecast - Maintenance Guide

## Adding New Data Sources
To include new data (e.g., a SQL database or new JSON file):
1.  **Update `src/services/forecastService.ts`**:
    - Import/Read the new data source.
    - Map it to the common item structure (`id`, `name`, `category`, `stock`).
    - Append it to the `allItems` array before the prompt generation.

## Updating Context (Seasonality)
The current context is hardcoded for **Winter (Jan-Feb-Mar)**. To change this:
1.  **Edit `src/services/forecastService.ts`**:
    - Locate the `context` string.
    - Update the descriptions for the incoming season.
    - *Example for Summer*: "Expect Heatwave -> Dehydration -> ORS/Saline demand. Power cuts -> Generator fuel/Battery demand."

## API Key Rotation
- The system uses the `GEMINI_API_KEY` environment variable.
- Update this in `.env` if the key expires or is rotated.
- No code changes are required for key rotation.

## Troubleshooting
- **"No matches found"**: Check if `simple-assets.json` contains data.
- **"AI Forecast Unavailable"**: 
    - Check backend logs for API errors.
    - Check internet connectivity (server needs to reach AI API).
    - Check if the payload is too large ( > 50 items might hit token limits).
