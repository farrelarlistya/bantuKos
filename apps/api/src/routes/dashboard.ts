import type { FastifyInstance } from "fastify";
import {
  calculateCashSummary,
  calculateRoomDueStatus,
  DashboardBerandaResponseSchema,
  evaluateSubscriptionStatus,
  formatMonthYearId,
  formatShortMonthYearId,
  getBillingPeriod,
  sortRoomsByPriority,
  type CashEntryDirection,
  type CashEntryType,
  type DashboardRoomItem,
  type PlanCode,
  type RoomOccupancyStatus,
} from "@bantukos/shared";
import { requireOwnerWithKos } from "../lib/authGuard.js";
import { prisma } from "../lib/prisma.js";
import { clockService } from "../services/clockService.js";

export async function registerDashboardRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/health", async () => {
    const now = await clockService.getNow();
    const roomsCount = await prisma.room.count();
    return {
      ok: true,
      service: "bantukos-api",
      demoMode: process.env.DEMO_MODE !== "false",
      serverDateIso: now.toISOString(),
      billingPeriod: getBillingPeriod(now),
      roomsCount,
    };
  });

  app.get("/api/dashboard/beranda", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply);
    if (!ctx || !ctx.user.kos) return;

    const now = ctx.serverNow;
    const billingPeriod = getBillingPeriod(now);

    const owner = await prisma.user.findUnique({
      where: { id: ctx.user.id },
      include: {
        kosProfile: {
          include: {
            rooms: {
              orderBy: { code: "asc" },
            },
          },
        },
      },
    });

    if (!owner || !owner.kosProfile) {
      return reply.status(404).send({
        error: "Profil kos Anda belum tersedia. Silakan lengkapi profil kos di menu Akun.",
      });
    }

    const kos = owner.kosProfile;

    const [paidPayments, monthLedgerEntries] = await Promise.all([
      prisma.rentPayment.findMany({
        where: {
          kosId: kos.id,
          billingPeriod,
          status: "PAID",
        },
      }),
      prisma.cashLedgerEntry.findMany({
        where: {
          kosId: kos.id,
          entryDate: {
            gte: new Date(now.getFullYear(), now.getMonth(), 1),
            lt: new Date(now.getFullYear(), now.getMonth() + 1, 1),
          },
        },
      }),
    ]);

    const paidByRoomId = new Map<string, string>();
    for (const payment of paidPayments) {
      paidByRoomId.set(payment.roomId, payment.receiptCode);
    }

    const computedRooms: DashboardRoomItem[] = kos.rooms.map((room) => {
      const receiptCode = paidByRoomId.get(room.id) ?? null;
      const occupancyStatus = room.status as RoomOccupancyStatus;
      const due = calculateRoomDueStatus({
        occupancyStatus,
        dueDay: room.dueDay,
        isPaidForPeriod: receiptCode !== null,
        now,
      });

      return {
        id: room.id,
        code: room.code,
        floorLabel: room.floorLabel,
        monthlyRent: room.monthlyRent,
        dueDay: room.dueDay,
        occupancyStatus,
        activeTenantName: room.activeTenantName,
        activeTenantWhatsapp: room.activeTenantWhatsapp,
        dueStatus: due.status,
        dueLabel: due.label,
        dueDetailText: due.detailText,
        dueDaysDiff: due.daysDiff,
        duePriorityRank: due.priorityRank,
        receiptCodeForPeriod: receiptCode,
      };
    });

    const sortedRooms = sortRoomsByPriority(computedRooms);
    const priorityRooms = sortedRooms.filter(
      (r) => r.dueStatus === "OVERDUE" || r.dueStatus === "DUE_SOON"
    );
    const otherRooms = sortedRooms.filter(
      (r) => r.dueStatus !== "OVERDUE" && r.dueStatus !== "DUE_SOON"
    );

    const cashSummary = calculateCashSummary(
      monthLedgerEntries.map((row) => ({
        type: row.type as CashEntryType,
        direction: row.direction as CashEntryDirection,
        amount: row.amount,
        reversesEntryId: row.reversesEntryId,
      }))
    );

    const subEval = evaluateSubscriptionStatus(owner.activeUntil, now);

    const payload = {
      demoMode: process.env.DEMO_MODE !== "false",
      serverDateIso: now.toISOString(),
      billingPeriod,
      monthLabel: formatMonthYearId(billingPeriod),
      shortMonthLabel: formatShortMonthYearId(billingPeriod),
      owner: {
        name: owner.name,
        whatsapp: owner.whatsapp,
      },
      kos: {
        id: kos.id,
        name: kos.name,
        address: kos.address,
        utilityModel: kos.utilityModel as "TOKEN_MANDIRI" | "MASUK_SEWA",
      },
      subscription: {
        plan: owner.plan as PlanCode,
        activeUntilIso: owner.activeUntil.toISOString(),
        state: subEval.state,
        daysRemaining: subEval.daysRemaining,
        isReadOnly: subEval.isReadOnly,
      },
      summary: {
        totalRooms: computedRooms.length,
        occupiedRooms: computedRooms.filter((r) => r.occupancyStatus === "OCCUPIED").length,
        vacantRooms: computedRooms.filter((r) => r.occupancyStatus === "VACANT").length,
        overdueCount: computedRooms.filter((r) => r.dueStatus === "OVERDUE").length,
        dueSoonCount: computedRooms.filter((r) => r.dueStatus === "DUE_SOON").length,
        needActionCount: priorityRooms.length,
        paidCount: computedRooms.filter((r) => r.dueStatus === "PAID").length,
        scheduledCount: computedRooms.filter((r) => r.dueStatus === "SCHEDULED").length,
        rentIncome: cashSummary.rentIncome,
        totalExpense: cashSummary.totalExpense,
        netCashThisMonth: cashSummary.netProfit,
      },
      priorityRooms,
      otherRooms,
    };

    const validated = DashboardBerandaResponseSchema.parse(payload);
    return reply.send(validated);
  });
}
