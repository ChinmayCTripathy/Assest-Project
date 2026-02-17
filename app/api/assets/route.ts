import { NextRequest, NextResponse } from "next/server";
import { filterAssets, paginateAssets } from "@/lib/assetsData";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return NextResponse.json({ error: "Unauthorized: No token provided" }, { status: 401 });
  }

  // Verify token with backend
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api";
  const verifyRes = await fetch(`${backendUrl}/users/profile`, {
    headers: {
      "Authorization": authHeader,
      "ngrok-skip-browser-warning": "true",
    },
  });

  if (!verifyRes.ok) {
    return NextResponse.json({ error: "Unauthorized: Invalid token" }, { status: 401 });
  }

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
