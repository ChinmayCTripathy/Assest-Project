# Incident Logs Module

## Overview
The Incident Logs page is the central hub for recording unstructured maintenance data. It replaces ad-hoc notes with a structured system that acts as the data foundation for AI Breakdown Prediction.

## Features
- **Centralized Table:** View all reported incidents, sorted by date.
- **Smart Autofill:** Adding a log requires only selecting the Asset Name; the system automatically fetches and fills Type, Category, Location, Status, and AMC details.
- **Search & Filters:** Quickly find logs by asset name or incident type.
- **AI Integration:** A direct link to the **Breakdown Prediction** dashboard, which consumes these logs.

## Data Flow
- **Read:** Fetches from `GET /api/maintenance/logs`.
- **Write:** Posts to `POST /api/maintenance/logs`.
- **Autofill:** Queries `GET /api/maintenance/asset-details?name=...`.

## Usage
1. Navigate to **Maintenance > Incident Logs**.
2. Click **Add Incident Log**.
3. Select an Asset (e.g., "MRI Scanner"). Verify the auto-filled location and status.
4. Describe the issue (e.g., "Loud banging noise during startup").
5. Save. The log is immediately available for AI analysis.
