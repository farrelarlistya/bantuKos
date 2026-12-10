import type { FastifyInstance, FastifyRequest } from "fastify";
import { Prisma } from "@prisma/client";
import {
  formatMonthYearId,
  getBillingPeriod,
  PublicReceiptDetailSchema,
  ReceiptDetailSchema,
  RecordRentPaymentRequestSchema,
  RecordRentPaymentResponseSchema,
  VoidReceiptRequestSchema,
  VoidReceiptResponseSchema,
  type UtilityModel,
} from "@bantukos/shared";
import { requireOwnerWithKos } from "../lib/authGuard.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";
import { generateReceiptPdfBuffer } from "../services/receiptPdfService.js";
import {
  VoidDomainError,
  voidRentPaymentByReceiptCode,
} from "../services/voidLedgerService.js";

function buildPublicWebBaseUrl(request: FastifyRequest): string {
  const configured = process.env.PUBLIC_WEB_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const origin = request.headers.origin?.trim();
  if (origin) {
    return origin.replace(/\/+$/, "");
  }
  return "http://localhost:5173";
}

function getUniqueConstraintTarget(err: unknown): string {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") {
    return "";
  }
  const target = err.meta?.target;
  if (Array.isArray(target)) return target.join(",");
  if (typeof target === "string") return target;
  return "";
}

async function generateNextReceiptCode(
  tx: Prisma.TransactionClient,
  year: number
): Promise<string> {
  const prefix = `BK-${year}-`;
  const existing = await tx.rentPayment.findMany({
    where: {
      receiptCode: {
        startsWith: prefix,
      },
    },
    select: { receiptCode: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = row.receiptCode.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const num = Number.parseInt(suffix, 10);
      if (num > maxSeq) maxSeq = num;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export async function registerPaymentRoutes(app: FastifyInstance): Promise<void> {
  // 1. Catat pembayaran sewa lunas anti bayar ganda (FR-08, NFR-01)
  app.post<{ Params: { id: string } }>(
    "/api/rooms/:id/pay",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply, {
        requireWriteAccess: true,
      });
      if (!ctx || !ctx.user.kos) return;

      const body = parseBody(RecordRentPaymentRequestSchema, request.body ?? {}, reply);
      if (!body) return;

      const room = await prisma.room.findFirst({
        where: {
          id: request.params.id,
          kosId: ctx.kosId,
        },
      });

      if (!room) {
        return reply.status(404).send({
          error: "Data kamar tidak ditemukan di kos Anda.",
        });
      }

      if (room.status !== "OCCUPIED" || !room.activeTenantName) {
        return reply.status(400).send({
          error: "Kamar masih kosong. Isi data penghuni terlebih dahulu sebelum mencatat lunas.",
        });
      }

      const now = ctx.serverNow;
      const billingPeriod = body.billingPeriod ?? getBillingPeriod(now);
      const monthLabel = formatMonthYearId(billingPeriod);
      const activePeriodLock = `${room.id}:${billingPeriod}`;
      const year = Number.parseInt(billingPeriod.slice(0, 4), 10) || now.getFullYear();

      const maxAttempts = 5;
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
          const payment = await prisma.$transaction(async (tx) => {
            const alreadyPaid = await tx.rentPayment.findFirst({
              where: {
                roomId: room.id,
                billingPeriod,
                status: "PAID",
              },
              select: { receiptCode: true },
            });

            if (alreadyPaid) {
              const dupError = new Error("ALREADY_PAID");
              (dupError as Error & { receiptCode?: string }).receiptCode =
                alreadyPaid.receiptCode;
              throw dupError;
            }

            const receiptCode = await generateNextReceiptCode(tx, year);

            const createdPayment = await tx.rentPayment.create({
              data: {
                kosId: ctx.kosId,
                roomId: room.id,
                receiptCode,
                billingPeriod,
                activePeriodLock,
                tenantNameSnapshot: room.activeTenantName!,
                tenantWhatsappSnapshot: room.activeTenantWhatsapp ?? "",
                roomCodeSnapshot: room.code,
                amount: room.monthlyRent,
                status: "PAID",
                paidAt: now,
                createdByUserId: ctx.user.id,
              },
            });

            await tx.cashLedgerEntry.create({
              data: {
                kosId: ctx.kosId,
                type: "INCOME",
                category: "SEWA_KAMAR",
                direction: "IN",
                amount: room.monthlyRent,
                description: `Sewa Kamar ${room.code} — ${room.activeTenantName!} (${monthLabel})`,
                entryDate: now,
                relatedPaymentId: createdPayment.id,
                createdByUserId: ctx.user.id,
              },
            });

            return createdPayment;
          });

          const responsePayload = RecordRentPaymentResponseSchema.parse({
            ok: true,
            message: `Pembayaran Kamar ${room.code} (${monthLabel}) tercatat lunas dengan Nomor Kuitansi ${payment.receiptCode}.`,
            receipt: {
              id: payment.id,
              receiptCode: payment.receiptCode,
              billingPeriod: payment.billingPeriod,
              monthLabel,
              status: payment.status as "PAID" | "VOIDED",
              amount: payment.amount,
              paidAtIso: payment.paidAt.toISOString(),
              voidedAtIso: payment.voidedAt ? payment.voidedAt.toISOString() : null,
              voidReason: payment.voidReason,
              roomCode: payment.roomCodeSnapshot,
              tenantName: payment.tenantNameSnapshot,
              tenantWhatsapp: payment.tenantWhatsappSnapshot || null,
              kosName: ctx.user.kos.name,
              kosAddress: ctx.user.kos.address,
              ownerName: ctx.user.name,
              utilityModel: ctx.user.kos.utilityModel,
            },
          });

          return reply.status(201).send(responsePayload);
        } catch (err) {
          if (err instanceof Error && err.message === "ALREADY_PAID") {
            const existingCode = (err as Error & { receiptCode?: string }).receiptCode;
            return reply.status(409).send({
              error: `Pembayaran Kamar ${room.code} untuk ${monthLabel} sudah tercatat lunas${existingCode ? ` (${existingCode})` : ""}.`,
              existingReceiptCode: existingCode ?? null,
            });
          }

          const uniqueTarget = getUniqueConstraintTarget(err);
          if (uniqueTarget.includes("activePeriodLock")) {
            const existing = await prisma.rentPayment.findFirst({
              where: {
                roomId: room.id,
                billingPeriod,
                status: "PAID",
              },
              select: { receiptCode: true },
            });
            return reply.status(409).send({
              error: `Pembayaran Kamar ${room.code} untuk ${monthLabel} sudah tercatat lunas${existing?.receiptCode ? ` (${existing.receiptCode})` : ""}.`,
              existingReceiptCode: existing?.receiptCode ?? null,
            });
          }

          const isRetryableReceiptCollision = uniqueTarget.includes("receiptCode");
          const isSqliteBusy =
            err instanceof Error &&
            (err.message.includes("SQLITE_BUSY") ||
              err.message.includes("database is locked") ||
              err.message.includes("Transaction API error"));

          if ((isRetryableReceiptCollision || isSqliteBusy) && attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 25 * attempt));
            continue;
          }

          throw err;
        }
      }

      return reply.status(409).send({
        error: "Pembayaran sedang diproses bersamaan. Silakan periksa kembali status kamar.",
      });
    }
  );

  // 2. Detail kuitansi milik kos pemilik (FR-09)
  app.get<{ Params: { code: string } }>(
    "/api/receipts/:code",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply);
      if (!ctx || !ctx.user.kos) return;

      const receiptCode = request.params.code.trim().toUpperCase();
      const payment = await prisma.rentPayment.findFirst({
        where: {
          receiptCode,
          kosId: ctx.kosId,
        },
        include: {
          kos: {
            include: {
              owner: {
                select: { name: true },
              },
            },
          },
        },
      });

      if (!payment) {
        return reply.status(404).send({
          error: "Nomor kuitansi tidak ditemukan di kos Anda.",
        });
      }

      const payload = ReceiptDetailSchema.parse({
        id: payment.id,
        receiptCode: payment.receiptCode,
        billingPeriod: payment.billingPeriod,
        monthLabel: formatMonthYearId(payment.billingPeriod),
        status: payment.status as "PAID" | "VOIDED",
        amount: payment.amount,
        paidAtIso: payment.paidAt.toISOString(),
        voidedAtIso: payment.voidedAt ? payment.voidedAt.toISOString() : null,
        voidReason: payment.voidReason,
        roomCode: payment.roomCodeSnapshot,
        tenantName: payment.tenantNameSnapshot,
        tenantWhatsapp: payment.tenantWhatsappSnapshot || null,
        kosName: payment.kos.name,
        kosAddress: payment.kos.address,
        ownerName: payment.kos.owner.name,
        utilityModel: payment.kos.utilityModel as UtilityModel,
      });

      return reply.send(payload);
    }
  );

  // 3. Unduh / pratinjau Kuitansi PDF resmi untuk pemilik (FR-09, NFR-05)
  app.get<{ Params: { code: string }; Querystring: { download?: string } }>(
    "/api/receipts/:code/pdf",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply);
      if (!ctx) return;

      const receiptCode = request.params.code.trim().toUpperCase();
      const payment = await prisma.rentPayment.findFirst({
        where: {
          receiptCode,
          kosId: ctx.kosId,
        },
        include: {
          kos: {
            include: {
              owner: {
                select: { name: true },
              },
            },
          },
        },
      });

      if (!payment) {
        return reply.status(404).send({
          error: "Nomor kuitansi tidak ditemukan di kos Anda.",
        });
      }

      const baseUrl = buildPublicWebBaseUrl(request);
      const pdfBuffer = await generateReceiptPdfBuffer({
        receiptCode: payment.receiptCode,
        kosName: payment.kos.name,
        kosAddress: payment.kos.address,
        ownerName: payment.kos.owner.name,
        utilityModel: payment.kos.utilityModel as UtilityModel,
        tenantName: payment.tenantNameSnapshot,
        roomCode: payment.roomCodeSnapshot,
        billingPeriod: payment.billingPeriod,
        amount: payment.amount,
        status: payment.status as "PAID" | "VOIDED",
        paidAt: payment.paidAt,
        voidedAt: payment.voidedAt,
        voidReason: payment.voidReason,
        verificationUrl: `${baseUrl}/kuitansi/${payment.receiptCode}`,
      });

      const disposition = request.query.download === "1" ? "attachment" : "inline";
      return reply
        .header("Content-Type", "application/pdf")
        .header(
          "Content-Disposition",
          `${disposition}; filename="Kuitansi-${payment.receiptCode}.pdf"`
        )
        .header("Cache-Control", "no-store")
        .send(pdfBuffer);
    }
  );

  // 4. Detail kuitansi publik tanpa login (FR-10)
  app.get<{ Params: { code: string } }>(
    "/api/public/receipts/:code",
    async (request, reply) => {
      const receiptCode = request.params.code.trim().toUpperCase();
      const payment = await prisma.rentPayment.findUnique({
        where: { receiptCode },
        include: {
          kos: {
            select: {
              name: true,
              address: true,
              utilityModel: true,
            },
          },
        },
      });

      if (!payment) {
        return reply.status(404).send({
          error: "Nomor kuitansi tidak ditemukan. Periksa kembali tautan yang Anda terima.",
        });
      }

      const payload = PublicReceiptDetailSchema.parse({
        receiptCode: payment.receiptCode,
        billingPeriod: payment.billingPeriod,
        monthLabel: formatMonthYearId(payment.billingPeriod),
        status: payment.status as "PAID" | "VOIDED",
        amount: payment.amount,
        paidAtIso: payment.paidAt.toISOString(),
        voidedAtIso: payment.voidedAt ? payment.voidedAt.toISOString() : null,
        voidReason: payment.voidReason,
        roomCode: payment.roomCodeSnapshot,
        tenantName: payment.tenantNameSnapshot,
        kosName: payment.kos.name,
        kosAddress: payment.kos.address,
        utilityModel: payment.kos.utilityModel as UtilityModel,
      });

      return reply.send(payload);
    }
  );

  // 5. Unduh Kuitansi PDF publik tanpa login — generator identik dengan pemilik (FR-09, FR-10)
  app.get<{ Params: { code: string }; Querystring: { download?: string } }>(
    "/api/public/receipts/:code/pdf",
    async (request, reply) => {
      const receiptCode = request.params.code.trim().toUpperCase();
      const payment = await prisma.rentPayment.findUnique({
        where: { receiptCode },
        include: {
          kos: {
            include: {
              owner: {
                select: { name: true },
              },
            },
          },
        },
      });

      if (!payment) {
        return reply.status(404).send({
          error: "Nomor kuitansi tidak ditemukan. Periksa kembali tautan yang Anda terima.",
        });
      }

      const baseUrl = buildPublicWebBaseUrl(request);
      const pdfBuffer = await generateReceiptPdfBuffer({
        receiptCode: payment.receiptCode,
        kosName: payment.kos.name,
        kosAddress: payment.kos.address,
        ownerName: payment.kos.owner.name,
        utilityModel: payment.kos.utilityModel as UtilityModel,
        tenantName: payment.tenantNameSnapshot,
        roomCode: payment.roomCodeSnapshot,
        billingPeriod: payment.billingPeriod,
        amount: payment.amount,
        status: payment.status as "PAID" | "VOIDED",
        paidAt: payment.paidAt,
        voidedAt: payment.voidedAt,
        voidReason: payment.voidReason,
        verificationUrl: `${baseUrl}/kuitansi/${payment.receiptCode}`,
      });

      const disposition = request.query.download === "1" ? "attachment" : "inline";
      return reply
        .header("Content-Type", "application/pdf")
        .header(
          "Content-Disposition",
          `${disposition}; filename="Kuitansi-${payment.receiptCode}.pdf"`
        )
        .header("Cache-Control", "no-store")
        .send(pdfBuffer);
    }
  );

  // 6. Batalkan kuitansi pembayaran sewa salah catat (koreksi append-only, FR-12)
  app.post<{ Params: { code: string } }>(
    "/api/receipts/:code/void",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply, {
        requireWriteAccess: true,
      });
      if (!ctx) return;

      const body = parseBody(VoidReceiptRequestSchema, request.body, reply);
      if (!body) return;

      try {
        const result = await voidRentPaymentByReceiptCode({
          kosId: ctx.kosId,
          receiptCode: request.params.code,
          userId: ctx.user.id,
          reason: body.reason,
          now: ctx.serverNow,
        });

        const payload = VoidReceiptResponseSchema.parse({
          ok: true,
          message: result.message,
          receipt: result.receipt,
          reversalEntry: result.reversalEntry,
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
