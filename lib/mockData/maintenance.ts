export const amcList = [
  { asset: "MRI Scanner - Unit 5", vendor: "Siemens Healthineers", start: "2024-05-15", end: "2025-05-15", daysLeft: "175 days", cost: "₹5,50,000", status: "expiring soon" },
  { asset: "X-Ray Machine - ICU", vendor: "GE Healthcare", start: "2024-08-20", end: "2025-08-20", daysLeft: "273 days", cost: "₹2,80,000", status: "active" },
  { asset: "CT Scanner - Radiology", vendor: "Philips Medical", start: "2023-11-10", end: "2024-11-10", daysLeft: "Expired", cost: "₹8,20,000", status: "expired" },
  { asset: "Ventilator - Ward A", vendor: "Medtronic", start: "2024-01-05", end: "2025-01-05", daysLeft: "46 days", cost: "₹1,20,000", status: "active" },
];

export const warrantyAlerts = [
  { asset: "Patient Monitor - Ward A", purchase: "2024-01-05", warrantyEnd: "2025-01-05", daysLeft: "46 days", status: "expiring" },
  { asset: "Surgical Table - OT1", purchase: "2022-11-10", warrantyEnd: "2024-11-10", daysLeft: "Expired", status: "expired" },
  { asset: "ECG Machine - Emergency", purchase: "2024-06-12", warrantyEnd: "2025-06-12", daysLeft: "204 days", status: "active" },
];

export const maintenanceTasks = [
  { asset: "MRI Scanner - Unit 5", task: "Preventive Maintenance", date: "2025-11-25", priority: "high" },
  { asset: "X-Ray Machine - ICU", task: "Calibration", date: "2025-11-28", priority: "medium" },
  { asset: "CT Scanner", task: "Annual Inspection", date: "2025-12-05", priority: "high" },
  { asset: "Ventilator - Ward A", task: "Filter Replacement", date: "2025-12-10", priority: "medium" },
];
