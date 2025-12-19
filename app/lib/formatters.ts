export function formatINR(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "₹0";
  if (typeof value === "number" && Number.isFinite(value)) {
    return `₹${value.toLocaleString("en-IN")}`;
  }
  const raw = String(value).trim();
  if (!raw) return "₹0";
  const numeric = Number(raw.replace(/[^0-9.]/g, ""));
  if (Number.isFinite(numeric)) return `₹${numeric.toLocaleString("en-IN")}`;
  return raw.startsWith("₹") ? raw : `₹${raw}`;
}
