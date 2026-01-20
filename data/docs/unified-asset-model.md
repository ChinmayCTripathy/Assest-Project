# Unified Asset Model (Multi-Location)

## Overview
The **Unified Asset Model** solves the problem of "duplicate records" by allowing a single Asset ID to be tracked across multiple logical locations simultaneously. Previously, moving 5 items to "Maintenance" required splitting the record; now, it is handled via an internal distribution map.

## Data Structure
Each Asset Record (`SimpleAsset`) now contains a `locations` array:
```json
"locations": [
  { "id": "loc-1", "status": "Active", "quantity": 50, "district": "Khordha", "block": "Bhubaneswar" },
  { "id": "loc-2", "status": "Maintenance", "quantity": 5, "district": "Cuttack", "block": "SCB Medical" },
  { "id": "loc-3", "status": "In Storage", "quantity": 10, "district": "Khordha", "block": "Central Store" }
]
```
The root `quantity` field (e.g., 65) represents the **Total** sum of all location quantities.

## Key Benefits
1. **Single Source of Truth**: One ID for "Finger Pulse Oximeter" tracks global stock.
2. **Granular Status**: We know exactly how many are working vs. broken without complex queries.
3. **Simplified Movements**: Moving stock is just a quantity adjustment between location entries, not a record creation/deletion event.

## User Interface Changes
- **Asset List**: The "Location" column now shows a **"Multiple Locations"** button if the asset is split. Clicking it opens a modal with the breakdown.
- **Edit Asset**: The Edit Modal allows updating quantities for each specific status line independently.
- **Validation**: The system ensures the Total Quantity always matches the sum of the breakdown lines.
