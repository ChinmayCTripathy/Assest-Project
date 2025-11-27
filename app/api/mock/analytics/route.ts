import { NextResponse } from "next/server";
import {
  aiInsightKpis,
  aiInsightCards,
  aiModelPerformance,
  demandForecast,
  expiryPrediction,
  maintenancePrediction,
  fraudDetection,
} from "@/lib/mockData/analytics";

export async function GET() {
  return NextResponse.json({
    aiInsightKpis,
    aiInsightCards,
    aiModelPerformance,
    demandForecast,
    expiryPrediction,
    maintenancePrediction,
    fraudDetection,
  });
}
