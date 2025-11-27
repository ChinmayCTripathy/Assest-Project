import { NextRequest, NextResponse } from "next/server";
import { getAssetById } from "@/lib/assetsData";

export async function GET(_req: NextRequest, { params }: { params: { asset_id: string } }) {
  const asset = getAssetById(params.asset_id);
  if (!asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }
  return NextResponse.json(asset);
}
