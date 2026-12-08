import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  DevResetDemoResponseSchema,
  DevShiftClockRequestSchema,
  DevStateResponseSchema,
  evaluateSubscriptionStatus,
  formatDateId,
  formatMonthYearId,
  getBillingPeriod,
  normalizeWhatsapp,
  type DevStateResponse,
  type PlanCode,
  type SubscriptionState,
} from "@bantukos/shared";
import { prisma } from "../lib/prisma.js";
import {
  clearSessionCookie,
  getSessionFromRequest,
  setSessionCookie,
} from "../lib/session.js";
import { parseBody } from "../lib/validation.js";
import { resetDemoDatabase } from "../seed/resetDemo.js";
import { clockService } from "../services/clockService.js";
import { emailAdapter } from "../services/emailAdapter.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const SEED_OWNER_WHATSAPP = normalizeWhatsapp("081234567890");

function isDemoMode(): boolean {
  return process.env.DEMO_MODE !== "false";
}

function ensureDemoMode(reply: FastifyReply): boolean {
  if (!isDemoMode()) {
    reply.status(404).send({
      error: "Panel kontrol demo tidak aktif pada mode produksi.",
    });
    return false;
  }
  return true;
}

async function resolveTargetOwner(request: FastifyRequest) {
  const session = getSessionFromRequest(request);
  if (session && session.role === "OWNER") {
    const sessionOwner = await prisma.user.findFirst({
      where: { id: session.uid, role: "OWNER" },
    });
    if (sessionOwner) return sessionOwner;
  }

  const seededOwner = await prisma.user.findUnique({
    where: { whatsapp: SEED_OWNER_WHATSAPP },
  });
  if (seededOwner) return seededOwner;

  return prisma.user.findFirst({
    where: { role: "OWNER" },
    orderBy: { createdAt: "asc" },
  });
}

async function buildDevStatePayload(request: FastifyRequest): Promise<DevStateResponse> {
  const [now, offsetDays, ownersCount, roomsCount, paymentsCount, ledgerCount, targetOwner] =
    await Promise.all([
      clockService.getNow(),
      clockService.getOffsetDays(),
      prisma.user.count({ where: { role: "OWNER" } }),
      prisma.room.count(),
      prisma.rentPayment.count(),
      prisma.cashLedgerEntry.count(),
      resolveTargetOwner(request),
    ]);

  const billingPeriod = getBillingPeriod(now);

  let targetOwnerPayload: DevStateResponse["targetOwner"] = null;
  if (targetOwner) {
    const sub = evaluateSubscriptionStatus(targetOwner.activeUntil, now);
    targetOwnerPayload = {
      id: targetOwner.id,
      name: targetOwner.name,
      whatsapp: targetOwner.whatsapp,
      email: targetOwner.email,
      plan: targetOwner.plan as PlanCode,
      activeUntilIso: targetOwner.activeUntil.toISOString(),
      subscriptionState: sub.state as SubscriptionState,
      daysRemaining: sub.daysRemaining,
      isReadOnly: sub.isReadOnly,
    };
  }

  return DevStateResponseSchema.parse({
    demoMode: true,
    serverDateIso: now.toISOString(),
    offsetDays,
    billingPeriod,
    monthLabel: formatMonthYearId(billingPeriod),
    stats: {
      ownersCount,
      roomsCount,
      paymentsCount,
      ledgerCount,
    },
    targetOwner: targetOwnerPayload,
    recentEmails: emailAdapter.getRecentSimulatedEmails(),
  });
}

export async function registerDevRoutes(app: FastifyInstance): Promise<void> {
  // 1. Status panel kontrol demo (FR-15)
  app.get("/api/dev/state", async (request, reply) => {
    if (!ensureDemoMode(reply)) return;
    const payload = await buildDevStatePayload(request);
    return reply.send(payload);
  });

  // 2. Geser tanggal ClockService (+1, +3, +30, -1, dst) (FR-15, NFR-06)
  app.post("/api/dev/clock/shift", async (request, reply) => {
    if (!ensureDemoMode(reply)) return;

    const body = parseBody(DevShiftClockRequestSchema, request.body, reply);
    if (!body) return;

    const newNow = await clockService.shiftDays(body.deltaDays);
    const state = await buildDevStatePayload(request);
    return reply.send({
      ok: true,
      message: `Tanggal simulasi digeser ke ${formatDateId(newNow)}.`,
      state,
    });
  });

  // 3. Reset tanggal ClockService ke hari ini nyata (offset 0) (FR-15)
  app.post("/api/dev/clock/reset", async (request, reply) => {
    if (!ensureDemoMode(reply)) return;

    const newNow = await clockService.resetToToday();
    const state = await buildDevStatePayload(request);
    return reply.send({
      ok: true,
      message: `Tanggal simulasi dikembalikan ke hari ini (${formatDateId(newNow)}).`,
      state,
    });
  });

  // 4. Simulasi masa paket berakhir dengan memajukan ClockService melewati activeUntil (FR-13, FR-15)
  app.post("/api/dev/simulate-expire", async (request, reply) => {
    if (!ensureDemoMode(reply)) return;

    const targetOwner = await resolveTargetOwner(request);
    if (!targetOwner) {
      return reply.status(404).send({
        error: "Akun pemilik kos tidak ditemukan. Jalankan Reset Demo terlebih dahulu.",
      });
    }

    const now = await clockService.getNow();
    const diffMs = targetOwner.activeUntil.getTime() - now.getTime();
    let newNow = now;

    if (diffMs >= 0) {
      const daysToAdvance = Math.ceil(diffMs / MS_PER_DAY) + 2;
      newNow = await clockService.shiftDays(daysToAdvance);
    }

    const state = await buildDevStatePayload(request);
    return reply.send({
      ok: true,
      message: `Tanggal simulasi dimajukan ke ${formatDateId(newNow)} agar masa paket ${targetOwner.name} berakhir (mode baca-saja).`,
      state,
    });
  });

  // 5. Reset seluruh database demo ke 12 kamar bersih & 0 transaksi (FR-15, NFR-07)
  app.post("/api/dev/reset-demo", async (request, reply) => {
    if (!ensureDemoMode(reply)) return;

    const startMs = Date.now();
    const currentSession = getSessionFromRequest(request);
    let previousWhatsapp: string | null = null;
    if (currentSession) {
      const currentUser = await prisma.user.findUnique({
        where: { id: currentSession.uid },
        select: { whatsapp: true },
      });
      previousWhatsapp = currentUser?.whatsapp ?? null;
    }

    const result = await resetDemoDatabase();
    emailAdapter.clearSimulatedEmails();

    // Pertahankan sesi bila pengguna sedang masuk sebagai akun demo bawaan (Ibu Ratna / Admin)
    if (previousWhatsapp) {
      const reseededUser = await prisma.user.findUnique({
        where: { whatsapp: previousWhatsapp },
        select: { id: true, role: true },
      });
      if (reseededUser) {
        setSessionCookie(
          reply,
          reseededUser.id,
          reseededUser.role as "OWNER" | "ADMIN"
        );
      } else {
        clearSessionCookie(reply);
      }
    }

    const elapsedMs = Date.now() - startMs;

    const payload = DevResetDemoResponseSchema.parse({
      ok: true,
      message: `Data demo dikembalikan bersih: ${result.roomsCount} kamar, 0 pembayaran, dan 0 catatan kas.`,
      roomsCount: result.roomsCount,
      paymentsCount: result.paymentsCount,
      ledgerCount: result.ledgerCount,
      demoDateIso: result.demoDateIso,
      elapsedMs,
    });

    return reply.send(payload);
  });
}
