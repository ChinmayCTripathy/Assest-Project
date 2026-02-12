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

export function formatDateTime(isoString: string | undefined | null) {
  if (!isoString) return "-";
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${dd}/${mm}/${yyyy} ${hours}:${minutes}`;
  } catch (e) {
    return isoString || "-";
  }
}

