import "dotenv/config";
import assert from "node:assert/strict";
import { buildServer } from "../server.js";
import { isBonusesFeatureEnabled } from "../lib/features.js";
import { prisma } from "../lib/prisma.js";
import { resetDemoDatabase } from "../seed/resetDemo.js";

function extractSessionCookie(setCookieHeader: string | string[] | undefined): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const found = list.find((c) => c.startsWith("bantukos_session="));
  assert.ok(found, "Expected bantukos_session Set-Cookie header");
  return found.split(";")[0]!;
}

async function run() {
  console.log("[verify-integration] Menyiapkan database demo bersih...");
  await resetDemoDatabase();

  const internalSecret =
    process.env.INTERNAL_API_SECRET?.trim() || "bantukos-local-internal-secret";
  const webhookSecret = process.env.MAYAR_WEBHOOK_SECRET?.trim();
  const app = await buildServer();

  try {
    // 1. Kuota promo awal sebelum transaksi LandingPage
    const promoInit = await app.inject({
      method: "GET",
      url: "/api/public/promo-status",
    });
    assert.equal(promoInit.statusCode, 200);
    const promoInitJson = promoInit.json<{
      quotaLimit: number;
      paidAnnualPromoCount: number;
      remainingQuota: number;
      promoActive: boolean;
    }>();
    assert.equal(promoInitJson.paidAnnualPromoCount, 0);
    assert.equal(promoInitJson.remainingQuota, promoInitJson.quotaLimit);
    assert.equal(promoInitJson.promoActive, true);
    console.log("✓ [Promo] Status awal kuota promo aktif terbaca bersih");

    // 2. Endpoint internal wajib menolak tanpa X-Internal-Secret
    const unauthCheckout = await app.inject({
      method: "POST",
      url: "/api/internal/checkout",
      payload: {
        name: "Pak Budi",
        whatsapp: "081377778888",
        email: "budi@kosbaru.id",
        plan: "annual",
      },
    });
    assert.equal(unauthCheckout.statusCode, 401);
    console.log("✓ [Security] Endpoint internal menolak akses tanpa X-Internal-Secret (401)");

    // 3. Checkout pemilik baru lewat LandingPage (Paket 1 Tahun promo)
    const checkoutRes = await app.inject({
      method: "POST",
      url: "/api/internal/checkout",
      headers: { "x-internal-secret": internalSecret },
      payload: {
        name: "Pak Hendra",
        whatsapp: "0813-7777-8888",
        email: "hendra@kosbaru.id",
        plan: "annual",
        variant: "b",
        ctaPosition: "cta_3_scarcity",
      },
    });
    assert.equal(
      checkoutRes.statusCode,
      201,
      `Checkout gagal: ${checkoutRes.body}`
    );
    const checkoutJson = checkoutRes.json<{
      orderCode: string;
      mode: string;
      checkoutUrl: string;
      amount: number;
      isPromoAnnual: boolean;
    }>();
    assert.ok(checkoutJson.orderCode.startsWith("BK-"));
    assert.equal(checkoutJson.mode, "simulation");
    assert.equal(checkoutJson.amount, 249000);
    assert.equal(checkoutJson.isPromoAnnual, true);

    // 4. Cek detail pesanan masih PENDING sebelum bayar
    const orderPendingRes = await app.inject({
      method: "GET",
      url: `/api/internal/orders/${checkoutJson.orderCode}`,
      headers: { "x-internal-secret": internalSecret },
    });
    assert.equal(orderPendingRes.statusCode, 200);
    const orderPendingJson = orderPendingRes.json<{
      status: string;
      activationUrl: string | null;
    }>();
    assert.equal(orderPendingJson.status, "PENDING");
    assert.equal(orderPendingJson.activationUrl, null);

    // 5. Simulasi bayar lunas → akun + MagicToken dibuat, kuota promo berkurang 1
    const simPaidRes = await app.inject({
      method: "POST",
      url: `/api/internal/orders/${checkoutJson.orderCode}/simulate-paid`,
      headers: { "x-internal-secret": internalSecret },
      payload: { landingOrigin: "http://localhost:3000" },
    });
    assert.equal(simPaidRes.statusCode, 200, `Simulasi lunas gagal: ${simPaidRes.body}`);
    const simPaidJson = simPaidRes.json<{
      ok: boolean;
      alreadyPaid: boolean;
      activationUrl: string | null;
    }>();
    assert.equal(simPaidJson.ok, true);
    assert.equal(simPaidJson.alreadyPaid, false);
    assert.ok(simPaidJson.activationUrl?.includes("/aktivasi?token="));

    const promoAfter = await app.inject({
      method: "GET",
      url: "/api/public/promo-status",
    });
    const promoAfterJson = promoAfter.json<{
      paidAnnualPromoCount: number;
      remainingQuota: number;
    }>();
    assert.equal(promoAfterJson.paidAnnualPromoCount, 1);
    assert.equal(promoAfterJson.remainingQuota, promoInitJson.quotaLimit - 1);

    // 6. Halaman /terima-kasih membaca order PAID + bonus + link aktivasi
    const orderPaidRes = await app.inject({
      method: "GET",
      url: `/api/internal/orders/${checkoutJson.orderCode}`,
      headers: { "x-internal-secret": internalSecret },
    });
    assert.equal(orderPaidRes.statusCode, 200);
    const orderPaidJson = orderPaidRes.json<{
      status: string;
      hasBonus: boolean;
      hasPin: boolean;
      activationUrl: string | null;
    }>();
    assert.equal(orderPaidJson.status, "PAID");
    assert.equal(orderPaidJson.hasBonus, isBonusesFeatureEnabled());
    assert.equal(orderPaidJson.hasPin, false);
    assert.ok(orderPaidJson.activationUrl);

    const tokenUrl = new URL(orderPaidJson.activationUrl!);
    const activationToken = tokenUrl.searchParams.get("token");
    assert.ok(activationToken);

    // 7. Pengguna membuka /aktivasi?token=... di PWA & atur PIN + profil kos
    const inspectRes = await app.inject({
      method: "GET",
      url: `/api/auth/activation/${activationToken}`,
    });
    assert.equal(inspectRes.statusCode, 200);

    const completeRes = await app.inject({
      method: "POST",
      url: "/api/auth/activation/complete",
      payload: {
        token: activationToken,
        pin: "654321",
        kosName: "Kos Baru Integrasi",
        kosAddress: "Jl. Pogung No. 8",
        utilityModel: "TOKEN_MANDIRI",
      },
    });
    assert.equal(
      completeRes.statusCode,
      200,
      `Aktivasi gagal: ${completeRes.body}`
    );
    const sessionCookie = extractSessionCookie(completeRes.headers["set-cookie"]);
    assert.ok(sessionCookie);

    // Setelah token dipakai, activationUrl kosong & hasPin menjadi true
    const orderAfterAct = await app.inject({
      method: "GET",
      url: `/api/internal/orders/${checkoutJson.orderCode}`,
      headers: { "x-internal-secret": internalSecret },
    });
    const orderAfterActJson = orderAfterAct.json<{
      hasPin: boolean;
      activationUrl: string | null;
    }>();
    assert.equal(orderAfterActJson.hasPin, true);
    assert.equal(orderAfterActJson.activationUrl, null);
    console.log(
      `✓ [E2E New Owner] Checkout (${checkoutJson.orderCode}) → Simulasi Lunas → Promo berkurang → Aktivasi PWA lulus`
    );

    // 8. Edge case: Pemilik lama (Ibu Ratna) membeli lagi lewat LandingPage & webhook Mayar idempoten
    const beforeRatna = await prisma.user.findUniqueOrThrow({
      where: { whatsapp: "6281234567890" },
    });

    const renewCheckout = await app.inject({
      method: "POST",
      url: "/api/internal/checkout",
      headers: { "x-internal-secret": internalSecret },
      payload: {
        name: "Ibu Ratna",
        whatsapp: "081234567890",
        email: "ratna@kosmelati.demo",
        plan: "monthly",
        variant: "a",
        ctaPosition: "cta_1_hero",
      },
    });
    assert.equal(renewCheckout.statusCode, 201);
    const renewOrderCode = renewCheckout.json<{ orderCode: string }>().orderCode;

    const webhookHeaders: Record<string, string> = {};
    if (webhookSecret) {
      webhookHeaders["x-callback-token"] = webhookSecret;
    }

    const webhookRes1 = await app.inject({
      method: "POST",
      url: "/api/webhooks/mayar",
      headers: webhookHeaders,
      payload: {
        event: "payment.received",
        data: {
          id: `mayar-tx-${renewOrderCode}`,
          status: "paid",
          description: `BantuKos Paket 1 Bulan (${renewOrderCode})`,
        },
      },
    });
    assert.equal(webhookRes1.statusCode, 200);
    assert.equal(webhookRes1.json<{ alreadyPaid: boolean }>().alreadyPaid, false);

    const afterRatna1 = await prisma.user.findUniqueOrThrow({
      where: { whatsapp: "6281234567890" },
    });
    const diffMs =
      afterRatna1.activeUntil.getTime() - beforeRatna.activeUntil.getTime();
    assert.equal(diffMs, 30 * 24 * 60 * 60 * 1000);
    assert.equal(afterRatna1.plan, "annual");

    // Webhook kedua dengan payload sama harus idempoten (alreadyPaid: true, tidak menambah hari lagi)
    const webhookRes2 = await app.inject({
      method: "POST",
      url: "/api/webhooks/mayar",
      headers: webhookHeaders,
      payload: {
        event: "payment.received",
        data: {
          id: `mayar-tx-${renewOrderCode}`,
          status: "paid",
          description: `BantuKos Paket 1 Bulan (${renewOrderCode})`,
        },
      },
    });
    assert.equal(webhookRes2.statusCode, 200);
    assert.equal(webhookRes2.json<{ alreadyPaid: boolean }>().alreadyPaid, true);

    const afterRatna2 = await prisma.user.findUniqueOrThrow({
      where: { whatsapp: "6281234567890" },
    });
    assert.equal(
      afterRatna2.activeUntil.getTime(),
      afterRatna1.activeUntil.getTime()
    );
    console.log(
      "✓ [Webhook Mayar & Existing Owner] Perpanjangan otomatis +30 hari, plan tetap annual, & idempoten lulus"
    );

    console.log("\n[verify-integration] SEMUA UJI INTEGRASI LANDINGPAGE ↔ API ↔ PWA LULUS 100%!");
  } finally {
    await app.close();
    await resetDemoDatabase();
    await prisma.$disconnect();
    console.log(
      "[verify-integration] Database demo dikembalikan ke kondisi bersih (12 kamar, 0 transaksi)."
    );
  }
}

run().catch((err) => {
  console.error("[verify-integration] GAGAL:", err);
  process.exit(1);
});
