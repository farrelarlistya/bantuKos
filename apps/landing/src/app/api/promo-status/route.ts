import { NextResponse } from "next/server";
import { fetchPromoStatus } from "@/lib/bantukos-api";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await fetchPromoStatus());
}
