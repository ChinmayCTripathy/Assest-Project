import { NextResponse } from "next/server";
import { assetList, movementLog, movementTimeline, stockDistribution, stockStatusTrend } from "@/lib/mockData/assets";

export async function GET() {
  return NextResponse.json({
    assets: assetList,
    stockDistribution,
    stockStatusTrend,
    movementTimeline,
    movementLog,
  });
}
