import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import { Asset } from "./types";

type AssetFilters = {
  district?: string;
  category?: string;
  status?: string;
  criticality?: string;
};

type Paginated<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
};

let cachedAssets: Asset[] | null = null;

function normalizeNumber(value: unknown): number {
  const num = typeof value === "string" ? Number(value.replace(/,/g, "")) : Number(value);
  return Number.isFinite(num) ? num : 0;
}

function parseDateMs(value?: string): number {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? 0 : ms;
}

function extractNumericId(value?: string): number {
  if (!value) return 0;
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isFinite(num) ? num : 0;
}

function getAssetSortValue(asset: Asset): number {
  return (
    parseDateMs(asset.purchase_date) ||
    parseDateMs(asset.last_maintenance_date) ||
    parseDateMs(asset.warranty_expiry_date) ||
    parseDateMs(asset.amc_expiry_date) ||
    extractNumericId(asset.asset_id)
  );
}

export function loadAssets(): Asset[] {
  if (cachedAssets) return cachedAssets;
  const csvPath = path.join(process.cwd(), "data", "osmcl_assets.csv");
  const content = fs.readFileSync(csvPath, "utf-8");
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  cachedAssets = records.map((row) => ({
    asset_id: row.asset_id,
    asset_name: row.asset_name,
    category: row.category,
    sub_category: row.sub_category,
    location_type: row.location_type,
    location_name: row.location_name,
    district: row.district,
    quantity: normalizeNumber(row.quantity),
    unit: row.unit,
    unit_cost_inr: normalizeNumber(row.unit_cost_inr),
    total_cost_inr: normalizeNumber(row.total_cost_inr),
    purchase_date: row.purchase_date,
    warranty_expiry_date: row.warranty_expiry_date,
    amc_expiry_date: row.amc_expiry_date,
    last_maintenance_date: row.last_maintenance_date,
    status: row.status,
    criticality: row.criticality,
    batch_number: row.batch_number || undefined,
    expiry_date: row.expiry_date || undefined,
    funding_source: row.funding_source,
    supplier_name: row.supplier_name,
  }));

  return cachedAssets;
}

export function filterAssets(filters: AssetFilters): Asset[] {
  const assets = loadAssets();
  const filtered = assets.filter((asset) => {
    const matchesDistrict = filters.district ? asset.district.toLowerCase() === filters.district.toLowerCase() : true;
    const matchesCategory = filters.category ? asset.category.toLowerCase() === filters.category.toLowerCase() : true;
    const matchesStatus = filters.status ? asset.status.toLowerCase() === filters.status.toLowerCase() : true;
    const matchesCriticality = filters.criticality ? asset.criticality.toLowerCase() === filters.criticality.toLowerCase() : true;
    return matchesDistrict && matchesCategory && matchesStatus && matchesCriticality;
  });
  return [...filtered].sort((a, b) => getAssetSortValue(b) - getAssetSortValue(a));
}

export function paginateAssets(data: Asset[], page = 1, pageSize = 10): Paginated<Asset> {
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    data: data.slice(start, end),
    total: data.length,
    page,
    pageSize,
  };
}

export function getAssetById(id: string): Asset | undefined {
  return loadAssets().find((asset) => asset.asset_id === id);
}

export function getStatusSummary() {
  const summary: Record<string, number> = {};
  for (const asset of loadAssets()) {
    summary[asset.status] = (summary[asset.status] || 0) + 1;
  }
  return summary;
}

export function getCriticalitySummary() {
  const summary: Record<string, number> = {};
  for (const asset of loadAssets()) {
    summary[asset.criticality] = (summary[asset.criticality] || 0) + 1;
  }
  return summary;
}

export function getRecentUpdates(limit = 6) {
  return [...loadAssets()]
    .sort((a, b) => (b.last_maintenance_date || "").localeCompare(a.last_maintenance_date || ""))
    .slice(0, limit)
    .map((asset) => ({
      asset: asset.asset_name,
      location: `${asset.location_type} ${asset.location_name}`.trim(),
      status: asset.status,
    }));
}

export function getTotalAssets() {
  return loadAssets().length;
}

export function getMonthlyUsage() {
  // Derive a simple usage proxy from purchase dates to visualize trends.
  const months = Array.from({ length: 12 }, (_, i) => i);
  const usage = months.map(() => 0);
  for (const asset of loadAssets()) {
    const date = new Date(asset.purchase_date);
    if (!Number.isNaN(date.getTime())) {
      usage[date.getMonth()] += 1;
    }
  }
  return usage;
}
