export const assetList = [
  { id: "AST-2025-1234", name: "MRI Scanner - Unit 5", type: "Medical", category: "Diagnostic", location: "Radiology - Floor 2", status: "Active", value: "₹2,50,00,000" },
  { id: "AST-2025-1235", name: "X-Ray Machine - ICU", type: "Medical", category: "Diagnostic", location: "ICU - Floor 3", status: "Active", value: "₹85,00,000" },
  { id: "AST-2025-1236", name: "Surgical Table - OT1", type: "Medical", category: "Surgical", location: "OT - Floor 4", status: "Maintenance", value: "₹12,50,000" },
  { id: "AST-2025-1237", name: "Patient Monitor - Ward A", type: "Medical", category: "Monitoring", location: "Ward A - Floor 1", status: "Active", value: "₹3,50,000" },
  { id: "AST-2025-1238", name: "Laptop - Dell XPS", type: "IT Asset", category: "Computer", location: "Admin - Floor 1", status: "Active", value: "₹1,20,000" },
  { id: "AST-2025-1239", name: "Ventilator - Ward B", type: "Medical", category: "Critical Care", location: "Ward B - Floor 2", status: "Active", value: "₹18,50,000" }
];

export const stockDistribution = [
  { label: "Medical Supplies", value: 39 },
  { label: "Consumables", value: 18 },
  { label: "Equipment Parts", value: 14 },
  { label: "PPE", value: 25 },
  { label: "Other", value: 4 },
];

export const stockStatusTrend = [
  { month: "Jan", inStock: 4200, lowStock: 85, overstock: 0 },
  { month: "Feb", inStock: 4380, lowStock: 82, overstock: 0 },
  { month: "Mar", inStock: 4510, lowStock: 78, overstock: 0 },
  { month: "Apr", inStock: 4620, lowStock: 74, overstock: 0 },
  { month: "May", inStock: 4705, lowStock: 72, overstock: 0 },
  { month: "Jun", inStock: 4830, lowStock: 70, overstock: 0 },
];

export const movementTimeline = [
  {
    title: "Warehouse → Radiology - Floor 2",
    description: "Installation",
    by: "John Doe",
    status: "Completed",
    time: "2025-11-20 14:30",
  },
  {
    title: "Radiology - Floor 2 → Service Center",
    description: "Scheduled Maintenance",
    by: "Tech Team",
    status: "Completed",
    time: "2025-10-12 09:15",
  },
  {
    title: "Service Center → Radiology - Floor 2",
    description: "Maintenance Complete",
    by: "Tech Team",
    status: "Completed",
    time: "2025-10-14 16:45",
  },
  {
    title: "Receiving → Warehouse",
    description: "Initial Receipt",
    by: "Warehouse Staff",
    status: "Completed",
    time: "2025-08-15 10:00",
  },
];

export const movementLog = [
  { date: "2025-11-20 14:30", from: "Warehouse", to: "Radiology - Floor 2", by: "John Doe", reason: "Installation", status: "Completed" },
  { date: "2025-10-12 09:15", from: "Radiology - Floor 2", to: "Service Center", by: "Tech Team", reason: "Scheduled Maintenance", status: "Completed" },
  { date: "2025-10-14 16:45", from: "Service Center", to: "Radiology - Floor 2", by: "Tech Team", reason: "Maintenance Complete", status: "Completed" },
  { date: "2025-09-05 11:20", from: "Warehouse", to: "Radiology - Floor 2", by: "Jane Smith", reason: "Department Transfer", status: "Completed" },
  { date: "2025-08-15 10:00", from: "Receiving", to: "Warehouse", by: "Warehouse Staff", reason: "Initial Receipt", status: "Completed" },
];
