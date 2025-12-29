export type InventoryStatusKey = "critical" | "low" | "overstock" | "in_stock";
export type InventoryBatchLike = { quantity?: number | string };
export type InventoryStatusInput = {
  quantity?: number | string;
  batches?: InventoryBatchLike[];
  minRequired?: number | string;
  reorderPoint?: number | string;
  maxLimit?: number | string;
  maxRecommended?: number | string;
  maxRecommendedQty?: number | string;
};

type InventoryStatusTheme = {
  label: string;
  className: string;
  color: string;
};

const inventoryStatusTheme: Record<InventoryStatusKey, InventoryStatusTheme> = {
  critical: {
    label: "Critical",
    className: "bg-rose-100 border border-rose-200 text-rose-800",
    color: "#ef4444",
  },
  low: {
    label: "Low Stock",
    className: "bg-orange-50 border border-orange-200 text-orange-700",
    color: "#f97316",
  },
  overstock: {
    label: "Overstock",
    className: "bg-purple-50 border border-purple-200 text-purple-700",
    color: "#a855f7",
  },
  in_stock: {
    label: "In Stock",
    className: "bg-emerald-50 border border-emerald-200 text-emerald-700",
    color: "#10b981",
  },
};

export const inventoryStatusOrder: InventoryStatusKey[] = ["critical", "low", "overstock", "in_stock"];

export const inventoryStatusLabels: Record<InventoryStatusKey, string> = Object.fromEntries(
  Object.entries(inventoryStatusTheme).map(([key, value]) => [key, value.label])
) as Record<InventoryStatusKey, string>;

export const inventoryStatusStyles: Record<InventoryStatusKey, string> = Object.fromEntries(
  Object.entries(inventoryStatusTheme).map(([key, value]) => [key, value.className])
) as Record<InventoryStatusKey, string>;

export const inventoryStatusColors: Record<InventoryStatusKey, string> = Object.fromEntries(
  Object.entries(inventoryStatusTheme).map(([key, value]) => [key, value.color])
) as Record<InventoryStatusKey, string>;

export const normalizeInventoryStatus = (value: unknown): InventoryStatusKey => {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === "critical") return "critical";
  if (raw === "low" || raw === "low stock" || raw === "low_stock") return "low";
  if (raw === "overstock" || raw === "over stock") return "overstock";
  if (raw === "in stock" || raw === "in_stock" || raw === "instock" || raw === "active") return "in_stock";
  return "in_stock";
};

export const getInventoryTotalQuantity = (input: InventoryStatusInput) => {
  if (Array.isArray(input.batches) && input.batches.length > 0) {
    return input.batches.reduce((sum, batch) => {
      const qty = Number(batch?.quantity);
      return sum + (Number.isFinite(qty) ? qty : 0);
    }, 0);
  }
  const qty = Number(input.quantity);
  return Number.isFinite(qty) ? qty : 0;
};

export const deriveInventoryStatus = (input: InventoryStatusInput): InventoryStatusKey => {
  const total = getInventoryTotalQuantity(input);
  const minRequired = Number(input.minRequired) || 0;
  const reorderPoint = Number(input.reorderPoint) || 0;
  const maxLimit = Number(input.maxLimit ?? input.maxRecommended ?? input.maxRecommendedQty) || 0;
  if (total < minRequired) return "critical";
  if (total < reorderPoint) return "low";
  if (maxLimit > 0 && total > maxLimit) return "overstock";
  return "in_stock";
};
