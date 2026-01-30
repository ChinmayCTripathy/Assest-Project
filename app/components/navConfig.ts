import { LayoutDashboard, Boxes, Warehouse, LineChart, Bot, Wrench, FileText, Settings } from "lucide-react";

export type NavItem = { label: string; href: string; icon?: any };
export type NavGroup = { label: string; icon?: any; items: NavItem[]; href?: string };

export const navGroups: NavGroup[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/admin/dashboard",
    items: [],
  },
  {
    label: "Asset Management",
    icon: Boxes,
    items: [
      { label: "Asset List", href: "/admin/asset-list" },
      { label: "Scan Asset", href: "/admin/scan-asset" },
      { label: "Movement History", href: "/admin/movement-history" },
      { label: "Challan History", href: "/admin/challans" },
    ],
  },
  {
    label: "Inventory Management",
    icon: Warehouse,
    items: [
      { label: "Stock Dashboard", href: "/admin/inventory/stock-dashboard" },
      { label: "Warehouse Inventory", href: "/admin/inventory/warehouse-inventory" },
      { label: "Stock In", href: "/admin/inventory/stock-in" },
      { label: "Stock Out", href: "/admin/inventory/stock-out" },
      { label: "Inventory Receipts", href: "/admin/inventory/inventory-receipts" },
      { label: "Low Stock Alerts", href: "/admin/inventory/low-stock-alerts" },
      { label: "Expiry Alerts", href: "/admin/inventory/expiry-alerts" },
      { label: "Overstock Alerts", href: "/admin/inventory/overstock-alerts" },
      { label: "Purchase Orders", href: "/admin/purchase-orders" },
    ],
  },
  {
    label: "AI Analytics",
    icon: LineChart,
    items: [
      { label: "AI Insights", href: "/admin/ai-analytics/insights" },
      { label: "Demand Forecast", href: "/admin/analytics/forecast" },
      { label: "Risk Forecasting", href: "/admin/analytics/risk-forecasting" },
      { label: "Expiry Prediction", href: "/admin/ai-analytics/expiry-prediction" },
      { label: "Breakdown Prediction", href: "/admin/analytics/breakdown-prediction" },
      { label: "Maintenance Prediction", href: "/admin/ai-analytics/maintenance-prediction" },
      { label: "Emergency Preparedness", href: "/admin/ai-analytics/emergency" },
      { label: "Fraud Detection", href: "/admin/ai-analytics/fraud-detection" },
    ],
  },
  {
    label: "Maintenance",
    icon: Wrench,
    items: [
      { label: "AMC List", href: "/admin/maintenance/amc-list" },
      // { label: "Warranty Alerts", href: "/admin/maintenance/warranty-alerts" },
      // { label: "Maintenance Calendar", href: "/admin/maintenance/calendar" },
      { label: "Incident Logs", href: "/admin/maintenance/incident-logs" },
    ],
  },
  {
    label: "Audit & Reports",
    icon: FileText,
    items: [
      // { label: "Generate Report", href: "/admin/audit-reports/generate-report" },
      { label: "Audit Log", href: "/admin/audit-reports/audit-log" },
      { label: "Critical Assets Audit", href: "/admin/audit/critical-assets" },
      { label: "Depreciation Calculator", href: "/admin/audit-reports/depreciation-calculator" },
    ],
  },
  {
    label: "AI Assistant",
    icon: Bot,
    href: "/admin/ai-assistant/chatbot",
    items: [],
  },
  {
    label: "User Management",
    icon: Settings,
    href: "/admin/settings/user-management",
    items: [],
  },
  {
    label: "Profile Settings",
    icon: Settings,
    href: "/admin/settings/profile-settings",
    items: [],
  },
];
