import { NextRequest, NextResponse } from "next/server";
import { BantuKosApiError, simulateLandingOrderPaid } from "@/lib/bantukos-api";

function resolveSiteUrl(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("order") || "";
  if (!orderId) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  try {
    const result = await simulateLandingOrderPaid(orderId, resolveSiteUrl(req));
    if (!result) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.redirect(
      new URL(
        `/terima-kasih?order=${encodeURIComponent(orderId)}&simulasi=1`,
        req.url
      )
    );
  } catch (err) {
    if (err instanceof BantuKosApiError && err.status === 403) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Gagal memproses simulasi pembayaran." },
      { status: 500 }
    );
  }
}
