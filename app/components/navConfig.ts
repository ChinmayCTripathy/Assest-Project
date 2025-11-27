import { LayoutDashboard, Boxes, Warehouse, LineChart, Bot, Wrench, FileText, Settings } from "lucide-react";

export type NavItem = { label: string; href: string; icon?: any };
export type NavGroup = { label: string; icon?: any; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    items: [{ label: "Overview", href: "/admin/dashboard" }],
  },
  {
    label: "Asset Management",
    icon: Boxes,
    items: [
      { label: "Asset List", href: "/admin/asset-list" },
      { label: "Add Asset", href: "/admin/add-asset" },
      { label: "Scan Asset", href: "/admin/scan-asset" },
      { label: "Movement History", href: "/admin/movement-history" },
    ],
  },
  {
    label: "Inventory",
    icon: Warehouse,
    items: [
      { label: "Stock Dashboard", href: "/admin/inventory/stock-dashboard" },
      { label: "Warehouse Inventory", href: "/admin/inventory/warehouse-inventory" },
      { label: "Stock In", href: "/admin/inventory/stock-in" },
      { label: "Stock Out", href: "/admin/inventory/stock-out" },
      { label: "Low Stock Alerts", href: "/admin/inventory/low-stock-alerts" },
      { label: "Expiry Alerts", href: "/admin/inventory/expiry-alerts" },
      { label: "Overstock Alerts", href: "/admin/inventory/overstock-alerts" },
    ],
  },
  {
    label: "AI Analytics",
    icon: LineChart,
    items: [
      { label: "AI Insights", href: "/admin/ai-analytics/insights" },
      { label: "Demand Forecast", href: "/admin/ai-analytics/demand-forecast" },
      { label: "Expiry Prediction", href: "/admin/ai-analytics/expiry-prediction" },
      { label: "Maintenance Prediction", href: "/admin/ai-analytics/maintenance-prediction" },
      { label: "Fraud Detection", href: "/admin/ai-analytics/fraud-detection" },
    ],
  },
  {
    label: "Maintenance",
    icon: Wrench,
    items: [
      { label: "AMC List", href: "/admin/maintenance/amc-list" },
      { label: "Warranty Alerts", href: "/admin/maintenance/warranty-alerts" },
      { label: "Breakdown Prediction", href: "/admin/maintenance/breakdown-prediction" },
      { label: "Maintenance Calendar", href: "/admin/maintenance/calendar" },
    ],
  },
  {
    label: "Audit & Reports",
    icon: FileText,
    items: [
      { label: "Generate Report", href: "/admin/audit-reports/generate-report" },
      { label: "Audit Log", href: "/admin/audit-reports/audit-log" },
      { label: "Depreciation Calculator", href: "/admin/audit-reports/depreciation-calculator" },
    ],
  },
  {
    label: "AI Assistant",
    icon: Bot,
    items: [
      { label: "Chatbot", href: "/admin/ai-assistant/chatbot" },
      { label: "Voice Assistant", href: "/admin/ai-assistant/voice-assistant" },
    ],
  },
  {
    label: "Settings",
    icon: Settings,
    items: [
      { label: "User Management", href: "/admin/settings/user-management" },
      { label: "Profile Settings", href: "/admin/settings/profile-settings" },
    ],
  },
];
