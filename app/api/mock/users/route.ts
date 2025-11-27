import { NextResponse } from "next/server";
import { users, profile } from "@/lib/mockData/users";

export async function GET() {
  return NextResponse.json({ users, profile });
}
