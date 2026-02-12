import { NextRequest, NextResponse } from "next/server";
import { getAssetById } from "@/lib/assetsData";


export async function GET(_req: NextRequest, { params }: { params: Promise<{ asset_id: string }> }) {
  const { asset_id } = await params;
  const asset = getAssetById(asset_id);
  // ... rest of logic
  if (!asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }
  return NextResponse.json(asset);
}
