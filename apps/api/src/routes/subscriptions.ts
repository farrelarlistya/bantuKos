import type { FastifyInstance } from "fastify";
import {
  calculateExtendedActiveUntil,
  evaluateSubscriptionStatus,
  formatDateId,
  RenewSubscriptionRequestSchema,
  RenewSubscriptionResponseSchema,
  resolveEffectivePlan,
  SUBSCRIPTION_PLANS,
  SubscriptionStatusResponseSchema,
  type PlanCode,
} from "@bantukos/shared";
import { requireRole } from "../lib/authGuard.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";
import { paymentGatewayAdapter } from "../services/paymentGatewayAdapter.js";

function extractOrderNote(provider: string, externalRef: string | null): string | null {
  if (provider !== "ADMIN_MANUAL" || !externalRef) return null;
  const separatorIndex = externalRef.indexOf("|");
  if (separatorIndex === -1) return null;
  const note = externalRef.slice(separatorIndex + 1).trim();
  return note.length > 0 ? note : null;
}

export async function registerSubscriptionRoutes(app: FastifyInstance): Promise<void> {
  // 1. Status masa aktif paket & riwayat perpanjangan milik pemilik (FR-13)
  app.get("/api/subscription", async (request, reply) => {
    const ctx = await requireRole(request, reply, ["OWNER"]);
    if (!ctx) return;

    const orders = await prisma.subscriptionOrder.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const payload = SubscriptionStatusResponseSchema.parse({
      plan: ctx.user.plan,
      activeUntilIso: ctx.user.activeUntilIso,
      state: ctx.user.subscriptionState,
      daysRemaining: ctx.user.daysRemaining,
      isReadOnly: ctx.user.isReadOnly,
      providerMode: paymentGatewayAdapter.getProviderMode(),
      orders: orders.map((order) => ({
        id: order.id,
        plan: order.plan as PlanCode,
        amount: order.amount,
        status: order.status === "PAID" ? "PAID" : "PENDING",
        provider: order.provider,
        externalRef: order.externalRef,
        note: extractOrderNote(order.provider, order.externalRef),
        paidAtIso: order.paidAt ? order.paidAt.toISOString() : null,
        createdAtIso: order.createdAt.toISOString(),
      })),
    });

    return reply.send(payload);
  });

  // 2. Perpanjang paket langganan lewat Adapter simulasi / Mayar (FR-13)
  // Sengaja tetap diizinkan meskipun akun sedang dalam mode baca-saja (EXPIRED).
  app.post("/api/subscription/renew", async (request, reply) => {
    const ctx = await requireRole(request, reply, ["OWNER"]);
    if (!ctx) return;

    const body = parseBody(RenewSubscriptionRequestSchema, request.body, reply);
    if (!body) return;

    const dbUser = await prisma.user.findUnique({
      where: { id: ctx.user.id },
    });

    if (!dbUser) {
      return reply.status(401).send({
        error: "Sesi masuk berakhir. Silakan masuk lagi.",
      });
    }

    const planSpec = SUBSCRIPTION_PLANS[body.plan];
    const now = ctx.serverNow;

    const gatewayResult = await paymentGatewayAdapter.processSubscriptionRenewal({
      userId: dbUser.id,
      userName: dbUser.name,
      email: dbUser.email,
      whatsapp: dbUser.whatsapp,
      plan: body.plan,
      planLabel: planSpec.label,
      amount: planSpec.priceRupiah,
      now,
    });

    const newActiveUntil = calculateExtendedActiveUntil(
      dbUser.activeUntil,
      now,
      body.plan
    );
    const effectivePlan = resolveEffectivePlan(
      dbUser.plan as PlanCode,
      dbUser.activeUntil,
      now,
      body.plan
    );

    const { updatedUser, createdOrder } = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: dbUser.id },
        data: {
          plan: effectivePlan,
          activeUntil: newActiveUntil,
        },
      });

      const order = await tx.subscriptionOrder.create({
        data: {
          userId: dbUser.id,
          plan: body.plan,
          amount: planSpec.priceRupiah,
          status: gatewayResult.status,
          provider: gatewayResult.provider,
          externalRef: gatewayResult.externalRef,
          paidAt: gatewayResult.paidAt,
        },
      });

      return { updatedUser: user, createdOrder: order };
    });

    const subEval = evaluateSubscriptionStatus(updatedUser.activeUntil, now);

    const payload = RenewSubscriptionResponseSchema.parse({
      ok: true,
      message: `Masa aktif bertambah +${planSpec.durationDays} hari (aktif sampai ${formatDateId(updatedUser.activeUntil)}). Semua fitur pencatatan siap dipakai kembali.`,
      subscription: {
        plan: updatedUser.plan as PlanCode,
        activeUntilIso: updatedUser.activeUntil.toISOString(),
        state: subEval.state,
        daysRemaining: subEval.daysRemaining,
        isReadOnly: subEval.isReadOnly,
      },
      order: {
        id: createdOrder.id,
        plan: createdOrder.plan as PlanCode,
        amount: createdOrder.amount,
        status: createdOrder.status === "PAID" ? "PAID" : "PENDING",
        provider: createdOrder.provider,
        externalRef: createdOrder.externalRef,
        note: null,
        paidAtIso: createdOrder.paidAt ? createdOrder.paidAt.toISOString() : null,
        createdAtIso: createdOrder.createdAt.toISOString(),
      },
    });

    return reply.status(201).send(payload);
  });
}
