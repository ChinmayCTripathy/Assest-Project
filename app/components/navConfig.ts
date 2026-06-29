import {
  LayoutDashboard,
  Boxes,
  Warehouse,
  LineChart,
  Bot,
  FileText,
  Settings,
  Video,
  ShoppingCart
} from "lucide-react";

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
      { label: "Asset Tracking", href: "/admin/asset-tracking" },
      { label: "Movement History", href: "/admin/movement-history" },
      { label: "Update History", href: "/admin/update-history" },
      { label: "Challan History", href: "/admin/challans" },
      // Maintenance items moved here
      { label: "AMC List", href: "/admin/maintenance/amc-list" },
      { label: "Incident Logs", href: "/admin/maintenance/incident-logs" },
      { label: "Asset Mapping", href: "/admin/asset-mapping" },
    ],
  },
  {
    label: "Inventory Management",
    icon: Warehouse,
    items: [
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
    label: "Procurement",
    icon: ShoppingCart,
    items: [
      { label: "Asset Requisition", href: "/admin/procurement/requisitions" },
      { label: "Asset Procurement", href: "/admin/procurement/procurement" },
      { label: "Contract Evaluation", href: "/admin/procurement/contracts" },
    ],
  },
  {
    label: "Meetings",
    icon: Video,
    href: "/admin/meetings",
    items: [],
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
    label: "Audit & Reports",
    icon: FileText,
    items: [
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
    label: "Dataset Configuration",
    icon: Settings,
    href: "/admin/settings/dataset-config",
    items: [],
  },
  {
    label: "Profile Settings",
    icon: Settings,
    href: "/admin/settings/profile-settings",
    items: [],
  },
];