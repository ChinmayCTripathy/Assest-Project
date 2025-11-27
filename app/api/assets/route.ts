import { NextRequest, NextResponse } from "next/server";
import { filterAssets, paginateAssets } from "@/lib/assetsData";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const filters = {
    district: searchParams.get("district") || undefined,
    category: searchParams.get("category") || undefined,
    status: searchParams.get("status") || undefined,
    criticality: searchParams.get("criticality") || undefined,
  };

  const page = Number(searchParams.get("page") || 1) || 1;
  const pageSize = Number(searchParams.get("pageSize") || 10) || 10;

  const filtered = filterAssets(filters);
  const paginated = paginateAssets(filtered, page, pageSize);

  return NextResponse.json(paginated);
}
