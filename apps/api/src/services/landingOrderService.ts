import crypto from "node:crypto";
import {
  addDays,
  calculateExtendedActiveUntil,
  formatWhatsappLocal,
  hasBonusAccess,
  PromoStatusResponseSchema,
  resolveEffectivePlan,
  SUBSCRIPTION_PLANS,
  type PlanCode,
  type PromoStatusResponse,
} from "@bantukos/shared";
import { isBonusesFeatureEnabled } from "../lib/features.js";
import { prisma } from "../lib/prisma.js";
import { clockService } from "./clockService.js";
import { emailAdapter } from "./emailAdapter.js";
import { sendMetaCapiEvent } from "./metaCapiService.js";

const DEFAULT_PROMO_END_TIMESTAMP = "2026-12-31T23:59:59+07:00";

export function getAppBaseUrl(): string {
  return (process.env.APP_BASE_URL || "http://localhost:5173").replace(/\/+$/, "");
}

export function getLandingBaseUrl(override?: string): string {
  return (override || process.env.LANDING_BASE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

export function generateOrderCode(): string {
  return `BK-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;
}

export async function getPromoStatus(): Promise<PromoStatusResponse> {
  const quotaLimit = Number(process.env.PROMO_QUOTA_LIMIT || "20") || 20;
  const promoEndTimestamp =
    process.env.PROMO_END_TIMESTAMP || DEFAULT_PROMO_END_TIMESTAMP;

  const [paidAnnualPromoCount, now] = await Promise.all([
    prisma.subscriptionOrder.count({
      where: {
        status: "PAID",
        isPromoAnnual: true,
      },
    }),
    clockService.getNow(),
  ]);

  const remainingQuota = Math.max(0, quotaLimit - paidAnnualPromoCount);
  const notExpired = now.getTime() < new Date(promoEndTimestamp).getTime();
  const promoActive = remainingQuota > 0 && notExpired;

  return PromoStatusResponseSchema.parse({
    quotaLimit,
    paidAnnualPromoCount,
    remainingQuota,
    promoEndTimestamp,
    promoActive,
  });
}

export interface FulfillOrderOptions {
  provider: "SIMULATION" | "MAYAR";
  externalRef?: string | null;
  landingOrigin?: string;
}

export async function fulfillSubscriptionOrderByCode(
  orderCode: string,
  options: FulfillOrderOptions
) {
  const existingOrder = await prisma.subscriptionOrder.findUnique({
    where: { orderCode },
    include: { user: true },
  });

  if (!existingOrder) {
    return { found: false as const };
  }

  if (existingOrder.status === "PAID") {
    const existingToken = await prisma.magicToken.findFirst({
      where: {
        orderCode,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    return {
      found: true as const,
      alreadyPaid: true as const,
      order: existingOrder,
      activationToken: existingToken?.token ?? null,
      activationUrl: existingToken
        ? `${getAppBaseUrl()}/aktivasi?token=${encodeURIComponent(existingToken.token)}`
        : null,
    };
  }

  const now = await clockService.getNow();
  const plan = existingOrder.plan as PlanCode;
  const planSpec = SUBSCRIPTION_PLANS[plan];
  const token = crypto.randomBytes(24).toString("hex");
  const tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const txResult = await prisma.$transaction(async (tx) => {
    const freshOrder = await tx.subscriptionOrder.findUnique({
      where: { id: existingOrder.id },
      include: { user: true },
    });

    if (!freshOrder) {
      return { notFound: true as const };
    }

    if (freshOrder.status === "PAID") {
      const activeToken = await tx.magicToken.findFirst({
        where: {
          orderCode,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });

      return {
        notFound: false as const,
        alreadyPaid: true as const,
        order: freshOrder,
        targetUser: freshOrder.user,
        token: activeToken?.token ?? null,
      };
    }

    let existingUser = freshOrder.userId
      ? await tx.user.findUnique({ where: { id: freshOrder.userId } })
      : null;

    if (!existingUser && (freshOrder.buyerWhatsapp || freshOrder.buyerEmail)) {
      const orConds: Array<{ whatsapp?: string; email?: string }> = [];
      if (freshOrder.buyerWhatsapp) {
        orConds.push({ whatsapp: freshOrder.buyerWhatsapp });
      }
      if (freshOrder.buyerEmail) {
        orConds.push({ email: freshOrder.buyerEmail });
      }
      if (orConds.length > 0) {
        existingUser = await tx.user.findFirst({ where: { OR: orConds } });
      }
    }

    let targetUser;

    if (existingUser) {
      const newActiveUntil = calculateExtendedActiveUntil(
        existingUser.activeUntil,
        now,
        plan
      );
      const effectivePlan = resolveEffectivePlan(
        existingUser.plan as PlanCode,
        existingUser.activeUntil,
        now,
        plan
      );

      targetUser = await tx.user.update({
        where: { id: existingUser.id },
        data: {
          plan: effectivePlan,
          activeUntil: newActiveUntil,
        },
      });
    } else {
      if (!freshOrder.buyerWhatsapp || !freshOrder.buyerEmail) {
        throw new Error(
          `Order ${orderCode} tidak memiliki data kontak lengkap untuk pembuatan akun.`
        );
      }

      targetUser = await tx.user.create({
        data: {
          role: "OWNER",
          name: freshOrder.buyerName || "Pemilik Kos",
          whatsapp: freshOrder.buyerWhatsapp,
          email: freshOrder.buyerEmail,
          pinHash: null,
          pinSalt: null,
          plan,
          activeUntil: addDays(now, planSpec.durationDays),
        },
      });
    }

    const updatedOrder = await tx.subscriptionOrder.update({
      where: { id: freshOrder.id },
      data: {
        status: "PAID",
        userId: targetUser.id,
        paidAt: now,
        provider: options.provider,
        externalRef: options.externalRef ?? freshOrder.externalRef,
      },
    });

    await tx.magicToken.create({
      data: {
        token,
        userId: targetUser.id,
        purpose: "ACTIVATION",
        orderCode,
        expiresAt: tokenExpiresAt,
      },
    });

    return {
      notFound: false as const,
      alreadyPaid: false as const,
      order: updatedOrder,
      targetUser,
      token,
    };
  });

  if (txResult.notFound) {
    return { found: false as const };
  }

  if (txResult.alreadyPaid) {
    return {
      found: true as const,
      alreadyPaid: true as const,
      order: txResult.order,
      activationToken: txResult.token,
      activationUrl: txResult.token
        ? `${getAppBaseUrl()}/aktivasi?token=${encodeURIComponent(txResult.token)}`
        : null,
    };
  }

  const activationUrl = `${getAppBaseUrl()}/aktivasi?token=${encodeURIComponent(
    txResult.token
  )}`;
  const landingBaseUrl = getLandingBaseUrl(options.landingOrigin);

  if (txResult.targetUser) {
    await emailAdapter.sendMagicLinkEmail({
      to: txResult.targetUser.email,
      recipientName: txResult.targetUser.name,
      whatsapp: formatWhatsappLocal(txResult.targetUser.whatsapp),
      purpose: "ACTIVATION",
      actionUrl: activationUrl,
      planLabel: planSpec.label,
      orderCode,
      includesBonus: isBonusesFeatureEnabled() && hasBonusAccess(plan),
      landingBaseUrl,
    });

    await sendMetaCapiEvent({
      eventName: "Purchase",
      eventId: `pur_${orderCode}`,
      email: txResult.targetUser.email,
      phone: txResult.targetUser.whatsapp,
      value: txResult.order.amount,
      currency: "IDR",
      eventSourceUrl: `${landingBaseUrl}/terima-kasih`,
      customData: {
        order_id: orderCode,
        plan,
        variant: txResult.order.variant || "a",
      },
    });
  }

  return {
    found: true as const,
    alreadyPaid: false as const,
    order: txResult.order,
    activationToken: txResult.token,
    activationUrl,
  };
}
