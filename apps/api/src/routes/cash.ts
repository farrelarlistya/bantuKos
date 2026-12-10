import type { FastifyInstance } from "fastify";
import {
  BillingPeriodSchema,
  calculateCashSummary,
  CashLedgerMonthlyResponseSchema,
  CreateExpenseRequestSchema,
  CreateExpenseResponseSchema,
  formatMonthYearId,
  formatShortMonthYearId,
  getBillingPeriod,
  VoidCashEntryRequestSchema,
  VoidCashEntryResponseSchema,
  type CashCategory,
  type CashEntryDirection,
  type CashEntryType,
} from "@bantukos/shared";
import { requireOwnerWithKos } from "../lib/authGuard.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";
import {
  voidCashLedgerEntry,
  VoidDomainError,
} from "../services/voidLedgerService.js";

function parseMonthRange(billingPeriod: string): { start: Date; end: Date } {
  const [yearStr, monthStr] = billingPeriod.split("-");
  const year = Number.parseInt(yearStr ?? "2026", 10);
  const monthIdx = Number.parseInt(monthStr ?? "1", 10) - 1;
  return {
    start: new Date(year, monthIdx, 1, 0, 0, 0, 0),
    end: new Date(year, monthIdx + 1, 1, 0, 0, 0, 0),
  };
}

function parseEntryDate(input: string | undefined, fallback: Date): Date {
  if (!input) return fallback;
  const [yearStr, monthStr, dayStr] = input.split("-");
  const year = Number.parseInt(yearStr ?? "", 10);
  const month = Number.parseInt(monthStr ?? "", 10);
  const day = Number.parseInt(dayStr ?? "", 10);
  if (!year || !month || !day) return fallback;
  const parsed = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return fallback;
  }
  return parsed;
}

export async function registerCashRoutes(app: FastifyInstance): Promise<void> {
  // 1. Ringkasan & daftar kronologis Buku Kas Kos per bulan (FR-11, NFR-01)
  app.get<{ Querystring: { period?: string } }>("/api/cash", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply);
    if (!ctx || !ctx.user.kos) return;

    const now = ctx.serverNow;
    const currentBillingPeriod = getBillingPeriod(now);

    let billingPeriod = currentBillingPeriod;
    if (request.query.period?.trim()) {
      const parsed = BillingPeriodSchema.safeParse(request.query.period.trim());
      if (!parsed.success) {
        return reply.status(400).send({
          error: "Format bulan tidak valid. Gunakan pilihan bulan yang tersedia.",
        });
      }
      billingPeriod = parsed.data;
    }

    const { start, end } = parseMonthRange(billingPeriod);

    const rows = await prisma.cashLedgerEntry.findMany({
      where: {
        kosId: ctx.kosId,
        entryDate: {
          gte: start,
          lt: end,
        },
      },
      include: {
        relatedPayment: {
          select: {
            receiptCode: true,
          },
        },
        reversedBy: {
          select: {
            id: true,
          },
        },
      },
      orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
    });

    const summary = calculateCashSummary(
      rows.map((row) => ({
        type: row.type as CashEntryType,
        direction: row.direction as CashEntryDirection,
        amount: row.amount,
        reversesEntryId: row.reversesEntryId,
      }))
    );

    const payload = CashLedgerMonthlyResponseSchema.parse({
      demoMode: process.env.DEMO_MODE !== "false",
      serverDateIso: now.toISOString(),
      currentBillingPeriod,
      billingPeriod,
      monthLabel: formatMonthYearId(billingPeriod),
      shortMonthLabel: formatShortMonthYearId(billingPeriod),
      kosName: ctx.user.kos.name,
      utilityModel: ctx.user.kos.utilityModel,
      isReadOnly: ctx.user.isReadOnly,
      summary,
      entries: rows.map((row) => ({
        id: row.id,
        type: row.type as CashEntryType,
        category: row.category as CashCategory,
        direction: row.direction as CashEntryDirection,
        amount: row.amount,
        description: row.description,
        entryDateIso: row.entryDate.toISOString(),
        createdAtIso: row.createdAt.toISOString(),
        relatedPaymentId: row.relatedPaymentId,
        relatedReceiptCode: row.relatedPayment?.receiptCode ?? null,
        reversesEntryId: row.reversesEntryId,
        isReversed: Boolean(row.reversedBy),
      })),
    });

    return reply.send(payload);
  });

  // 2. Catat pengeluaran kas kos baru (append-only, FR-11, NFR-01)
  app.post("/api/cash/expenses", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply, {
      requireWriteAccess: true,
    });
    if (!ctx) return;

    const body = parseBody(CreateExpenseRequestSchema, request.body, reply);
    if (!body) return;

    const entryDate = parseEntryDate(body.entryDate, ctx.serverNow);

    const created = await prisma.cashLedgerEntry.create({
      data: {
        kosId: ctx.kosId,
        type: "EXPENSE",
        category: body.category,
        direction: "OUT",
        amount: body.amount,
        description: body.description,
        entryDate,
        createdByUserId: ctx.user.id,
      },
    });

    const payload = CreateExpenseResponseSchema.parse({
      ok: true,
      message: "Pengeluaran kas kos berhasil dicatat.",
      entry: {
        id: created.id,
        type: "EXPENSE",
        category: created.category as CashCategory,
        direction: "OUT",
        amount: created.amount,
        description: created.description,
        entryDateIso: created.entryDate.toISOString(),
        createdAtIso: created.createdAt.toISOString(),
        relatedPaymentId: null,
        relatedReceiptCode: null,
        reversesEntryId: null,
        isReversed: false,
      },
    });

    return reply.status(201).send(payload);
  });

  // 3. Pembatalan salah catat (koreksi append-only, FR-12, NFR-01)
  app.post<{ Params: { id: string } }>(
    "/api/cash/entries/:id/void",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply, {
        requireWriteAccess: true,
      });
      if (!ctx) return;

      const body = parseBody(VoidCashEntryRequestSchema, request.body, reply);
      if (!body) return;

      try {
        const result = await voidCashLedgerEntry({
          kosId: ctx.kosId,
          entryId: request.params.id,
          userId: ctx.user.id,
          reason: body.reason,
          now: ctx.serverNow,
        });

        const payload = VoidCashEntryResponseSchema.parse({
          ok: true,
          message: result.message,
          reversalEntry: result.reversalEntry,
          voidedReceiptCode: result.voidedReceiptCode,
        });

        return reply.status(201).send(payload);
      } catch (err) {
        if (err instanceof VoidDomainError) {
          return reply.status(err.statusCode).send({ error: err.message });
        }
        throw err;
      }
    }
  );
}
