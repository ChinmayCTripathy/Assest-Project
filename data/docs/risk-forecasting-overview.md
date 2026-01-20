# Risk Forecasting and Analytics

## Overview
The **Risk Forecasting** dashboard (`/admin/analytics/risk-forecasting`) provides a geospatial view of supply chain risks across Odisha'a 30 districts. It combines deterministic data validation (stock levels, maintenance capability) with AI-synthesized context (weather, news).

## Key Features

### 1. Interactive Heatmap
- **Visualization**: An ECharts-based map of Odisha.
- **Color Scale**: Vibrant Green (Low Risk) → Amber (Medium Risk) → Red (High Risk).
- **Interactivity**: Clicking any district triggers a drilldown view to inspect block-level data.

### 2. Block-Level Drilldown
- **View**: A detailed **Table View** showing all blocks within the selected district.
- **Columns**: 
  - **Block Name**: Correctly mapped from `districts-blocks.json`.
  - **Risk Score**: 0-100 numerical score with visual progress bar.
  - **Level**: Badge indicating Critical/High/Medium/Low status.
  - **Key Facilities**: Status of CHCs and PHCs (e.g., "Critical Stock", "Active").

### 3. Risk Scoring Methodology
- **Deterministic Factors**:
  - **Low Stock**: Count of items below safe inventory levels.
  - **Maintenance Ratio**: Percentage of assets under repair vs. active.
- **Contextual Factors**:
  - **Climate Risk**: High heat or cyclone warnings (based on district location and season).
  - **News Sentiment**: Extracted from RSS/News feeds (e.g., "Road blockades", "Disease outbreak").
- **Calculation**: Scores are a composite weighted average, ensuring concrete data drives the alert level while context adds nuance.

## Usage
Administrators use this page to identify "Hotspots" where supply chain disruptions are imminent. The recommended workflow is:
1. Identify Red/Amber districts on the map.
2. Click to drill down into Blocks.
3. Check specific facilities with "Critical Stock" alerts.
4. Initiate a **Stock Transfer** or **Maintenance Order** to mitigate the risk.
