export const lowStockItems = [
  { name: "Surgical Masks N95", current: 25, min: 100, reorder: 150, status: "critical" },
  { name: "Disposable Syringes 5ml", current: 180, min: 200, reorder: 300, status: "low" },
  { name: "IV Fluid Bags 500ml", current: 45, min: 100, reorder: 150, status: "critical" },
  { name: "Oxygen Masks", current: 90, min: 100, reorder: 150, status: "low" },
];

export const expiryCards = [
  { label: "Critical (< 15 days)", value: "1 Item", tone: "critical" },
  { label: "High (15-20 days)", value: "1 Item", tone: "high" },
  { label: "Medium (20-30 days)", value: "2 Items", tone: "medium" },
  { label: "Low (30-45 days)", value: "1 Item", tone: "low" },
];

export const expiringItems = [
  { name: "Surgical Gloves (Box)", qty: 45, batch: "BTH-2345", expiry: "2025-12-15", days: 25, severity: "medium" },
  { name: "Saline Solution 500ml", qty: 120, batch: "BTH-2346", expiry: "2025-12-20", days: 30, severity: "medium" },
  { name: "Bandages (Sterile)", qty: 80, batch: "BTH-2347", expiry: "2025-12-08", days: 18, severity: "high" },
  { name: "Syringes 10ml", qty: 200, batch: "BTH-2348", expiry: "2025-12-03", days: 13, severity: "critical" },
  { name: "Cotton Swabs", qty: 150, batch: "BTH-2349", expiry: "2025-12-25", days: 35, severity: "low" },
];

export const overstockItems = [
  { name: "Cotton Balls (500g)", current: 450, max: 200, excess: 250, value: "₹12,500" },
  { name: "Bandage Rolls 4\"", current: 680, max: 300, excess: 380, value: "₹28,500" },
  { name: "Alcohol Swabs", current: 1200, max: 500, excess: 700, value: "₹42,000" },
];

export const stockDashboard = {
  totals: {
    items: 4892,
    lowStock: 67,
    overstock: 51,
    value: "₹12.5M",
    delta: "+8.5% from last month",
  },
  stockStatusTrend: [
    { month: "Jan", inStock: 4300, lowStock: 90, overstock: 0, critical: 22 },
    { month: "Feb", inStock: 4420, lowStock: 88, overstock: 0, critical: 20 },
    { month: "Mar", inStock: 4550, lowStock: 85, overstock: 0, critical: 18 },
    { month: "Apr", inStock: 4660, lowStock: 82, overstock: 0, critical: 16 },
    { month: "May", inStock: 4755, lowStock: 80, overstock: 0, critical: 15 },
    { month: "Jun", inStock: 4860, lowStock: 78, overstock: 0, critical: 14 },
  ],
  distribution: [
    { label: "Medical Supplies", value: 35 },
    { label: "Consumables", value: 18 },
    { label: "Equipment Parts", value: 14 },
    { label: "PPE", value: 25 },
    { label: "Other", value: 8 },
  ],
};

export const warehouseInventory = [
  { name: "Surgical Gloves (Box)", category: "PPE", quantity: 450, unit: "Box", location: "A-12", value: "₹45,000", status: "In Stock" },
  { name: "Saline Solution 500ml", category: "Medical Supplies", quantity: 1200, unit: "Bottle", location: "B-05", value: "₹60,000", status: "In Stock" },
  { name: "Syringes 10ml", category: "Consumables", quantity: 3500, unit: "Pieces", location: "A-08", value: "₹35,000", status: "In Stock" },
  { name: "IV Stand", category: "Equipment", quantity: 45, unit: "Pieces", location: "C-15", value: "₹2,25,000", status: "In Stock" },
  { name: "Bandages (Sterile)", category: "Medical Supplies", quantity: 25, unit: "Pack", location: "A-10", value: "₹12,500", status: "Low Stock" },
];

export const stockInGuidelines = [
  "Verify items against invoice",
  "Ensure quantities and expiry dates are correct",
  "Assign appropriate warehouse location",
];

export const stockOutGuidelines = [
  "Validate requested quantities",
  "Ensure department approvals",
  "Update movement logs",
];

export const stockInDefaultItem = {
  name: "",
  quantity: "",
  unit: "",
  batch: "",
  expiry: "",
  minRequired: "",
  reorderPoint: "",
  maxRecommended: "",
  category: "",
  value: "",
  batches: [],
  batchDecision: null,
  batchPrompted: false,
  manualEdits: {},
};
export const stockOutDefaultItem = { name: "", available: 0, quantity: "", batch: "", remarks: "", unit: "" };

export const stockInQuickTips = [
  "Fields marked with * are mandatory",
  "Click QR button to auto-generate code",
  "QR codes enable quick scanning and tracking",
];
