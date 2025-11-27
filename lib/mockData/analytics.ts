export const aiInsightKpis = [
  { label: "Prediction Accuracy", value: "91.5%", delta: "+2.3% from last month" },
  { label: "Cost Savings (This Month)", value: "₹8.2L", delta: "+15% from last month" },
  { label: "Wastage Prevented", value: "₹4.5L", delta: "+12% from last month" },
  { label: "Uptime Improvement", value: "98.2%", delta: "+1.5% from last month" },
];

export const aiInsightCards = [
  {
    title: "Demand Forecast Analysis",
    text: "AI predicts 25% increase in surgical supplies demand next month based on historical trends and seasonal patterns.",
    confidence: 92,
    color: "blue",
  },
  {
    title: "Expiry Risk Prediction",
    text: "12 items at high risk of expiring in the next 2 weeks. Early action can prevent ₹2.5L in wastage.",
    confidence: 88,
    color: "orange",
  },
  {
    title: "Maintenance Forecast",
    text: "5 assets showing early signs of potential breakdown. Predictive maintenance recommended.",
    confidence: 85,
    color: "red",
  },
  {
    title: "Fraud Detection",
    text: "3 unusual patterns detected in asset movements. Requires immediate investigation.",
    confidence: 95,
    color: "purple",
  },
];

export const aiModelPerformance = [
  { name: "Demand Forecasting", accuracy: 92, color: "#2563eb" },
  { name: "Expiry Prediction", accuracy: 88, color: "#f97316" },
  { name: "Fraud Detection", accuracy: 95, color: "#8b5cf6" },
];

export const demandForecast = {
  kpis: [
    { label: "Predicted Demand (Next Month)", value: "1,250 Units", subtitle: "+25% from current month" },
    { label: "Forecast Accuracy", value: "92%", subtitle: "Based on 6 months data" },
    { label: "Confidence Level", value: "High", subtitle: "95% confidence interval" },
  ],
  trend: [
    { month: "Jul", actual: 900, predicted: 950 },
    { month: "Aug", actual: 940, predicted: 970 },
    { month: "Sep", actual: 910, predicted: 920 },
    { month: "Oct", actual: 980, predicted: 1010 },
    { month: "Nov", actual: 1040, predicted: 1050 },
    { month: "Dec", actual: 1300, predicted: 1280 },
    { month: "Jan", actual: 0, predicted: 1310 },
    { month: "Feb", actual: 0, predicted: 1200 },
  ],
  categories: [
    { name: "Surgical Supplies", current: 450, predicted: 562, delta: "+25%" },
    { name: "PPE", current: 780, predicted: 890, delta: "+14%" },
    { name: "Medical Equipment", current: 120, predicted: 135, delta: "+12%" },
    { name: "Pharmaceuticals", current: 650, predicted: 715, delta: "+10%" },
  ],
};

export const expiryPrediction = {
  cards: [
    { title: "Critical Risk Items", value: "10 Items", detail: "Action required immediately", tone: "critical" },
    { title: "High Risk Items", value: "18 Items", detail: "Monitor closely", tone: "high" },
    { title: "Potential Savings", value: "₹2.5L", detail: "If action taken now", tone: "savings" },
  ],
  weekly: [
    { week: "Week 1", critical: 3, high: 5, medium: 8 },
    { week: "Week 2", critical: 2, high: 4, medium: 6 },
    { week: "Week 3", critical: 1, high: 6, medium: 9 },
    { week: "Week 4", critical: 4, high: 3, medium: 7 },
  ],
};

export const maintenancePrediction = {
  summary: [
    { label: "Critical Risk", value: "2 Assets" },
    { label: "High Risk", value: "1 Asset" },
    { label: "Avg. Prediction Accuracy", value: "85%" },
    { label: "Potential Downtime Saved", value: "120 hrs" },
  ],
  assets: [
    { name: "MRI Scanner - Unit 5", note: "Schedule immediate maintenance", probability: 78, days: 15, risk: "High Risk" },
    { name: "X-Ray Machine - ICU", note: "Plan preventive maintenance", probability: 45, days: 30, risk: "Medium Risk" },
    { name: "Ventilator - Ward A", note: "Urgent inspection required", probability: 82, days: 10, risk: "High Risk" },
    { name: "CT Scanner - Radiology", note: "Monitor performance", probability: 25, days: 60, risk: "Low Risk" },
  ],
};

export const fraudDetection = {
  summary: [
    { label: "Active Alerts", value: 3, detail: "Requires attention" },
    { label: "Resolved This Month", value: 8 },
    { label: "Detection Accuracy", value: "95%" },
    { label: "Fraud Prevented", value: "₹12.5L" },
  ],
  alerts: [
    {
      title: "Unauthorized Movement",
      description: "MRI Scanner moved without proper authorization or documentation",
      asset: "MRI Scanner - Unit 3",
      detected: "2025-11-19 14:30",
      confidence: "95%",
      status: "investigating",
      priority: "high",
    },
    {
      title: "Duplicate Entry",
      description: "Same asset transfer recorded twice within 10 minutes",
      asset: "Surgical Table - OT2",
      detected: "2025-11-18 10:15",
      confidence: "88%",
      status: "investigating",
      priority: "high",
    },
    {
      title: "Irregular Pattern",
      description: "Unusual stock out pattern detected - 3x higher than normal",
      asset: "Medical Supplies - Batch 445",
      detected: "2025-11-17 16:45",
      confidence: "72%",
      status: "resolved",
      priority: "medium",
    },
  ],
  rules: [
    "Unauthorized asset movement",
    "Duplicate transaction detection",
    "Irregular stock patterns",
    "After-hours activity monitoring",
  ],
};
