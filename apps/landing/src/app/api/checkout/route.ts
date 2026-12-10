import { NextRequest, NextResponse } from "next/server";
import { BantuKosApiError, createLandingCheckout } from "@/lib/bantukos-api";
import type { CtaPosition, PlanId, VariantId } from "@/lib/content";
import { sendMetaCapiEvent } from "@/lib/meta-capi";

function resolveSiteUrl(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      whatsapp?: string;
      email?: string;
      plan?: PlanId;
      variant?: VariantId;
      ctaPosition?: CtaPosition;
      eventId?: string;
      eventSourceUrl?: string;
    };

    const name = (body.name || "").trim();
    const whatsapp = (body.whatsapp || "").trim();
    const email = (body.email || "").trim();
    const plan: PlanId =
      body.plan === "monthly" ||
      body.plan === "semiannual" ||
      body.plan === "annual"
        ? body.plan
        : "annual";
    const variant: VariantId = body.variant === "b" ? "b" : "a";
    const ctaPosition: CtaPosition = body.ctaPosition || "cta_1_hero";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap wajib diisi minimal 2 huruf." },
        { status: 400 }
      );
    }
    if (whatsapp.replace(/\D/g, "").length < 9) {
      return NextResponse.json(
        { error: "Nomor WhatsApp aktif tidak valid." },
        { status: 400 }
      );
    }
    if (!email.includes("@") || !email.includes(".")) {
      return NextResponse.json(
        { error: "Alamat email tidak valid." },
        { status: 400 }
      );
    }

    const siteUrl = resolveSiteUrl(req);
    const result = await createLandingCheckout({
      name,
      whatsapp,
      email,
      plan,
      variant,
      ctaPosition,
      landingOrigin: siteUrl,
    });

    await sendMetaCapiEvent({
      eventName: "InitiateCheckout",
      eventId: body.eventId || `ic_${result.orderCode}`,
      email: email.toLowerCase(),
      phone: whatsapp,
      value: result.amount,
      currency: "IDR",
      eventSourceUrl: body.eventSourceUrl || siteUrl,
      clientIp: req.headers.get("x-forwarded-for") || undefined,
      userAgent: req.headers.get("user-agent") || undefined,
      customData: {
        order_id: result.orderCode,
        plan,
        variant,
        cta_position: ctaPosition,
      },
    });

    return NextResponse.json({
      orderId: result.orderCode,
      mode: result.mode,
      checkoutUrl: result.checkoutUrl,
    });
  } catch (err) {
    if (err instanceof BantuKosApiError && err.status >= 400 && err.status < 500) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[Checkout API Error]", err);
    return NextResponse.json(
      {
        error:
          "Gagal memproses pendaftaran pembayaran. Coba ulangi beberapa saat lagi.",
      },
      { status: 500 }
    );
  }
}
