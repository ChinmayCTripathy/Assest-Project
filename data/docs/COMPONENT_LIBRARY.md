# Component Library

## Core UI Components (`app/components`)

### Navigation
- **`SidebarAdmin`**: The vertical navigation. Uses `navConfig.ts` to define menu items and role-based visibility.
- **`TopbarAdmin`**: The horizontal header. Contains `NotificationBell` logic.

### Layout
- **`Card`**: Standard white container with shadow and padding.
- **`PageHeader`**: Standardized title + action button row.
- **`PageShell`**: Wraps page content in a responsive max-width container.

### Visualization
- **`AssetDistributionChart`**: Pie chart for asset categories.
- **`AssetTrendChart`**: Line chart for temporal data.
- **`StockDashboardCharts`**: Suite of bar/area charts for inventory.
- **`EnlargeableLineChart`**: A chart that opens in a modal for detailed inspection.
- **`RiskHeatmap`**: ECharts-based geospatial map for risk visualization.

### Data Display
- **`AssetTable`**: Reusable table with pagination support.
- **`StatusPill`**: Color-coded badge (Green/Red/Yellow) for status text.
- **`Badge`**: Smaller count indicator.
- **`KpiCard`**: Standard 4-value dashboard statistic card.

### Interaction
- **`DateInput`**: Styled date picker.
- **`AssistantChat`**: The floating or full-page Chat interface.
