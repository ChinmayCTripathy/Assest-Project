import { NextResponse } from "next/server";
import { amcList, warrantyAlerts, maintenanceTasks } from "@/lib/mockData/maintenance";

export async function GET() {
  return NextResponse.json({ amcList, warrantyAlerts, maintenanceTasks });
}
