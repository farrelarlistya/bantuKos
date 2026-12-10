import crypto from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  hasBonusAccess,
  LandingCheckoutRequestSchema,
  LandingCheckoutResponseSchema,
  LandingOrderDetailResponseSchema,
  resolveCheckoutPlanPrice,
  SUBSCRIPTION_PLANS,
  type PlanCode,
} from "@bantukos/shared";
import { isBonusesFeatureEnabled } from "../lib/features.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";
import {
  fulfillSubscriptionOrderByCode,
  generateOrderCode,
  getAppBaseUrl,
  getLandingBaseUrl,
  getPromoStatus,
} from "../services/landingOrderService.js";
import { paymentGatewayAdapter } from "../services/paymentGatewayAdapter.js";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyInternalSecret(
  request: FastifyRequest,
  reply: FastifyReply
): boolean {
  const isDemo = process.env.DEMO_MODE !== "false";
  const configured =
    process.env.INTERNAL_API_SECRET?.trim() ||
    (isDemo ? "bantukos-local-internal-secret" : "");

  if (!configured) {
    reply.status(500).send({
      error: "INTERNAL_API_SECRET belum dikonfigurasi pada server.",
    });
    return false;
  }

  const incomingHeader = request.headers["x-internal-secret"];
  const incoming =
    typeof incomingHeader === "string" ? incomingHeader.trim() : "";

  if (!incoming || !safeCompare(incoming, configured)) {
    reply.status(401).send({
      error: "Akses internal tidak diizinkan.",
    });
    return false;
  }

  return true;
}

export async function registerLandingRoutes(app: FastifyInstance): Promise<void> {
  // 1. Status kuota promo gelombang awal publik
  app.get("/api/public/promo-status", async (_request, reply) => {
    const status = await getPromoStatus();
    return reply.send(status);
  });

  // 2. Buat pesanan checkout dari server apps/landing
  app.post("/api/internal/checkout", async (request, reply) => {
    if (!verifyInternalSecret(request, reply)) return;

    const body = parseBody(LandingCheckoutRequestSchema, request.body, reply);
    if (!body) return;

    const promoStatus = await getPromoStatus();
    const { amount, isPromoAnnual } = resolveCheckoutPlanPrice(
      body.plan,
      promoStatus.promoActive
    );
    const planSpec = SUBSCRIPTION_PLANS[body.plan];
    const orderCode = generateOrderCode();
    const providerMode = paymentGatewayAdapter.getProviderMode();

    const createdOrder = await prisma.subscriptionOrder.create({
      data: {
        userId: null,
        orderCode,
        purpose: "NEW_ACCOUNT",
        buyerName: body.name,
        buyerWhatsapp: body.whatsapp,
        buyerEmail: body.email,
        plan: body.plan,
        amount,
        isPromoAnnual,
        status: "PENDING",
        provider: providerMode,
        variant: body.variant,
        ctaPosition: body.ctaPosition,
      },
    });

    const payment = await paymentGatewayAdapter.createLandingCheckoutPayment({
      orderCode,
      buyerName: body.name,
      buyerEmail: body.email,
      buyerWhatsapp: body.whatsapp,
      plan: body.plan,
      planLabel: planSpec.label,
      amount,
      landingBaseUrl: getLandingBaseUrl(body.landingOrigin),
    });

    if (payment.mayarPaymentId) {
      await prisma.subscriptionOrder.update({
        where: { id: createdOrder.id },
        data: { mayarPaymentId: payment.mayarPaymentId },
      });
    }

    const payload = LandingCheckoutResponseSchema.parse({
      orderCode,
      mode: payment.mode,
      checkoutUrl: payment.checkoutUrl,
      amount,
      isPromoAnnual,
    });

    return reply.status(201).send(payload);
  });

  // 3. Simulasi pembayaran lunas untuk mode SIMULATION lokal
  app.post<{
    Params: { orderCode: string };
    Body: { landingOrigin?: string } | undefined;
  }>("/api/internal/orders/:orderCode/simulate-paid", async (request, reply) => {
    if (!verifyInternalSecret(request, reply)) return;

    if (paymentGatewayAdapter.getProviderMode() !== "SIMULATION") {
      return reply.status(403).send({
        error: "Simulasi pembayaran dinonaktifkan saat mode Mayar aktif.",
      });
    }

    const orderCode = request.params.orderCode?.trim();
    if (!orderCode) {
      return reply.status(400).send({ error: "Kode pesanan tidak valid." });
    }

    const landingOrigin =
      request.body && typeof request.body.landingOrigin === "string"
        ? request.body.landingOrigin
        : undefined;

    const result = await fulfillSubscriptionOrderByCode(orderCode, {
      provider: "SIMULATION",
      externalRef: `SIM-LP-${orderCode}`,
      landingOrigin,
    });

    if (!result.found) {
      return reply.status(404).send({ error: "Pesanan tidak ditemukan." });
    }

    return reply.send({
      ok: true,
      orderCode,
      alreadyPaid: result.alreadyPaid,
      activationUrl: result.activationUrl,
    });
  });

  // 4. Detail pesanan untuk halaman /terima-kasih dan verifikasi bonus
  app.get<{ Params: { orderCode: string } }>(
    "/api/internal/orders/:orderCode",
    async (request, reply) => {
      if (!verifyInternalSecret(request, reply)) return;

      const orderCode = request.params.orderCode?.trim();
      if (!orderCode) {
        return reply.status(404).send({ error: "Pesanan tidak ditemukan." });
      }

      const order = await prisma.subscriptionOrder.findUnique({
        where: { orderCode },
        include: {
          user: {
            include: {
              kosProfile: true,
            },
          },
        },
      });

      if (!order) {
        return reply.status(404).send({ error: "Pesanan tidak ditemukan." });
      }

      const activeToken =
        order.status === "PAID"
          ? await prisma.magicToken.findFirst({
              where: {
                orderCode,
                usedAt: null,
                expiresAt: { gt: new Date() },
              },
              orderBy: { createdAt: "desc" },
            })
          : null;

      const plan = order.plan as PlanCode;
      const planSpec = SUBSCRIPTION_PLANS[plan];
      const hasPin = Boolean(order.user?.pinHash && order.user?.pinSalt);
      const isExistingAccount = Boolean(order.user?.kosProfile) || hasPin;
      const appBaseUrl = getAppBaseUrl();

      const payload = LandingOrderDetailResponseSchema.parse({
        orderCode,
        status: order.status === "PAID" ? "PAID" : "PENDING",
        plan,
        planLabel: planSpec.label,
        amount: order.amount,
        isPromoAnnual: order.isPromoAnnual,
        hasBonus: isBonusesFeatureEnabled() && hasBonusAccess(plan),
        buyerName: order.buyerName || order.user?.name || "Pemilik Kos",
        buyerWhatsapp: order.buyerWhatsapp || order.user?.whatsapp || "",
        buyerEmail: order.buyerEmail || order.user?.email || "",
        variant: order.variant === "b" ? "b" : "a",
        hasPin,
        isExistingAccount,
        activationUrl: activeToken
          ? `${appBaseUrl}/aktivasi?token=${encodeURIComponent(activeToken.token)}`
          : null,
        loginUrl: `${appBaseUrl}/masuk`,
      });

      return reply.send(payload);
    }
  );

  // 5. Webhook resmi Mayar (satu endpoint untuk pendaftaran LandingPage & perpanjangan)
  app.post("/api/webhooks/mayar", async (request, reply) => {
    const secret = process.env.MAYAR_WEBHOOK_SECRET?.trim() || "";
    const isProd = process.env.DEMO_MODE === "false";

    if (isProd && !secret) {
      return reply.status(500).send({
        error: "MAYAR_WEBHOOK_SECRET belum dikonfigurasi pada server.",
      });
    }

    if (secret) {
      const callbackToken = request.headers["x-callback-token"];
      const signature = request.headers["x-mayar-signature"];
      const incoming =
        (typeof callbackToken === "string" ? callbackToken : "") ||
        (typeof signature === "string" ? signature : "");

      if (!incoming || !safeCompare(incoming.trim(), secret)) {
        return reply.status(401).send({
          error: "Konfirmasi sistem pembayaran tidak sah.",
        });
      }
    }

    const payload = (request.body || {}) as {
      event?: string;
      data?: {
        id?: string;
        status?: string;
        productDescription?: string;
        description?: string;
      };
    };

    const eventName = (payload.event || "").toLowerCase();
    const statusText = (payload.data?.status || "").toLowerCase();
    const isPaidEvent =
      eventName === "payment.received" ||
      statusText === "paid" ||
      statusText === "success";

    if (!isPaidEvent) {
      return reply.send({ received: true, ignored: true });
    }

    let orderCode: string | null = null;
    const desc =
      payload.data?.productDescription || payload.data?.description || "";
    const match = desc.match(/BK-[A-Z0-9-]+/);
    if (match) {
      orderCode = match[0];
    } else if (payload.data?.id) {
      const found = await prisma.subscriptionOrder.findUnique({
        where: { mayarPaymentId: payload.data.id },
        select: { orderCode: true },
      });
      if (found?.orderCode) {
        orderCode = found.orderCode;
      }
    }

    if (!orderCode) {
      return reply.send({ received: true, orderNotFound: true });
    }

    const result = await fulfillSubscriptionOrderByCode(orderCode, {
      provider: "MAYAR",
      externalRef: payload.data?.id || null,
    });

    if (!result.found) {
      return reply.send({ received: true, orderNotFound: true });
    }

    return reply.send({
      received: true,
      orderCode,
      status: "paid",
      alreadyPaid: result.alreadyPaid,
    });
  });
}
