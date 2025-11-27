import { NextResponse } from "next/server";
import {
  lowStockItems,
  expiryCards,
  expiringItems,
  overstockItems,
  stockDashboard,
  warehouseInventory,
} from "@/lib/mockData/inventory";

export async function GET() {
  return NextResponse.json({
    lowStockItems,
    expiryCards,
    expiringItems,
    overstockItems,
    stockDashboard,
    warehouseInventory,
  });
}
