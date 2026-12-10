import { Prisma } from "@prisma/client";
import {
  formatMonthYearId,
  getBillingPeriod,
  type CashCategory,
  type CashEntryDirection,
  type CashEntryType,
  type CashLedgerEntryItem,
  type ReceiptDetail,
  type UtilityModel,
} from "@bantukos/shared";
import { prisma } from "../lib/prisma.js";

export class VoidDomainError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "VoidDomainError";
    this.statusCode = statusCode;
  }
}

function isUniqueReversalError(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") {
    return false;
  }
  const target = err.meta?.target;
  if (Array.isArray(target)) return target.join(",").includes("reversesEntryId");
  if (typeof target === "string") return target.includes("reversesEntryId");
  return false;
}

function resolveReversalEntryDate(originalEntryDate: Date, now: Date): Date {
  return getBillingPeriod(now) === getBillingPeriod(originalEntryDate)
    ? now
    : originalEntryDate;
}

function mapLedgerRowToDto(
  row: {
    id: string;
    type: string;
    category: string;
    direction: string;
    amount: number;
    description: string;
    entryDate: Date;
    createdAt: Date;
    relatedPaymentId: string | null;
    reversesEntryId: string | null;
  },
  relatedReceiptCode: string | null
): CashLedgerEntryItem {
  return {
    id: row.id,
    type: row.type as CashEntryType,
    category: row.category as CashCategory,
    direction: row.direction as CashEntryDirection,
    amount: row.amount,
    description: row.description,
    entryDateIso: row.entryDate.toISOString(),
    createdAtIso: row.createdAt.toISOString(),
    relatedPaymentId: row.relatedPaymentId,
    relatedReceiptCode,
    reversesEntryId: row.reversesEntryId,
    isReversed: false,
  };
}

export interface VoidCashEntryParams {
  kosId: string;
  entryId: string;
  userId: string;
  reason: string;
  now: Date;
}

export interface VoidCashEntryResult {
  reversalEntry: CashLedgerEntryItem;
  voidedReceiptCode: string | null;
  message: string;
}

/**
 * Membatalkan catatan kas (pemasukan sewa atau pengeluaran) secara append-only (FR-12, NFR-01).
 * Baris lama tidak pernah diubah atau dihapus; selalu membuat 1 entri koreksi pembalik.
 */
export async function voidCashLedgerEntry(
  params: VoidCashEntryParams
): Promise<VoidCashEntryResult> {
  const { kosId, entryId, userId, reason, now } = params;

  try {
    return await prisma.$transaction(async (tx) => {
      const original = await tx.cashLedgerEntry.findFirst({
        where: {
          id: entryId,
          kosId,
        },
        include: {
          reversedBy: {
            select: { id: true },
          },
          relatedPayment: true,
        },
      });

      if (!original) {
        throw new VoidDomainError("Catatan kas tidak ditemukan di kos Anda.", 404);
      }

      if (original.reversesEntryId !== null) {
        throw new VoidDomainError(
          "Catatan koreksi pembatalan tidak dapat dibatalkan ulang.",
          400
        );
      }

      if (original.reversedBy) {
        throw new VoidDomainError(
          "Catatan ini sudah pernah dibatalkan sebelumnya.",
          409
        );
      }

      const reversalDate = resolveReversalEntryDate(original.entryDate, now);

      // Kasus 1: Entri kas terkait pembayaran sewa kamar
      if (original.relatedPayment) {
        const payment = original.relatedPayment;
        if (payment.status === "VOIDED") {
          throw new VoidDomainError(
            `Kuitansi ${payment.receiptCode} sudah pernah dibatalkan sebelumnya.`,
            409
          );
        }

        await tx.rentPayment.update({
          where: { id: payment.id },
          data: {
            status: "VOIDED",
            activePeriodLock: null,
            voidedAt: now,
            voidReason: reason,
          },
        });

        const monthLabel = formatMonthYearId(payment.billingPeriod);
        const reversal = await tx.cashLedgerEntry.create({
          data: {
            kosId,
            type: "INCOME",
            category: "KOREKSI_BATAL",
            direction: "OUT",
            amount: original.amount,
            description: `Pembatalan Sewa Kamar ${payment.roomCodeSnapshot} — ${payment.tenantNameSnapshot} (${monthLabel}) · Alasan: ${reason}`,
            entryDate: reversalDate,
            relatedPaymentId: payment.id,
            reversesEntryId: original.id,
            createdByUserId: userId,
          },
        });

        return {
          reversalEntry: mapLedgerRowToDto(reversal, payment.receiptCode),
          voidedReceiptCode: payment.receiptCode,
          message: `Catatan pembayaran Kamar ${payment.roomCodeSnapshot} (${payment.receiptCode}) dibatalkan lewat koreksi resmi.`,
        };
      }

      // Kasus 2: Entri pengeluaran kas kos
      const reversalDirection: CashEntryDirection =
        original.direction === "OUT" ? "IN" : "OUT";
      const reversal = await tx.cashLedgerEntry.create({
        data: {
          kosId,
          type: original.type,
          category: "KOREKSI_BATAL",
          direction: reversalDirection,
          amount: original.amount,
          description: `Pembatalan Pengeluaran: ${original.description} · Alasan: ${reason}`,
          entryDate: reversalDate,
          relatedPaymentId: null,
          reversesEntryId: original.id,
          createdByUserId: userId,
        },
      });

      return {
        reversalEntry: mapLedgerRowToDto(reversal, null),
        voidedReceiptCode: null,
        message: "Catatan pengeluaran berhasil dibatalkan lewat koreksi resmi di Buku Kas Kos.",
      };
    });
  } catch (err) {
    if (isUniqueReversalError(err)) {
      throw new VoidDomainError("Catatan ini sudah pernah dibatalkan sebelumnya.", 409);
    }
    throw err;
  }
}

export interface VoidReceiptParams {
  kosId: string;
  receiptCode: string;
  userId: string;
  reason: string;
  now: Date;
}

export interface VoidReceiptResult {
  receipt: ReceiptDetail;
  reversalEntry: CashLedgerEntryItem;
  message: string;
}

/**
 * Membatalkan kuitansi pembayaran sewa berdasarkan Nomor Kuitansi secara append-only (FR-12).
 */
export async function voidRentPaymentByReceiptCode(
  params: VoidReceiptParams
): Promise<VoidReceiptResult> {
  const { kosId, userId, reason, now } = params;
  const receiptCode = params.receiptCode.trim().toUpperCase();

  try {
    return await prisma.$transaction(async (tx) => {
      const payment = await tx.rentPayment.findFirst({
        where: {
          receiptCode,
          kosId,
        },
        include: {
          kos: {
            include: {
              owner: {
                select: { name: true },
              },
            },
          },
          ledgerEntries: {
            where: { reversesEntryId: null },
            include: {
              reversedBy: {
                select: { id: true },
              },
            },
          },
        },
      });

      if (!payment) {
        throw new VoidDomainError("Nomor kuitansi tidak ditemukan di kos Anda.", 404);
      }

      if (payment.status === "VOIDED") {
        throw new VoidDomainError(
          `Kuitansi ${payment.receiptCode} sudah pernah dibatalkan sebelumnya.`,
          409
        );
      }

      const originalEntry = payment.ledgerEntries[0];
      if (!originalEntry) {
        throw new VoidDomainError(
          "Catatan kas asal untuk kuitansi ini tidak ditemukan.",
          404
        );
      }

      if (originalEntry.reversedBy) {
        throw new VoidDomainError(
          `Kuitansi ${payment.receiptCode} sudah pernah dibatalkan sebelumnya.`,
          409
        );
      }

      const updatedPayment = await tx.rentPayment.update({
        where: { id: payment.id },
        data: {
          status: "VOIDED",
          activePeriodLock: null,
          voidedAt: now,
          voidReason: reason,
        },
      });

      const monthLabel = formatMonthYearId(updatedPayment.billingPeriod);
      const reversalDate = resolveReversalEntryDate(originalEntry.entryDate, now);

      const reversal = await tx.cashLedgerEntry.create({
        data: {
          kosId,
          type: "INCOME",
          category: "KOREKSI_BATAL",
          direction: "OUT",
          amount: originalEntry.amount,
          description: `Pembatalan Sewa Kamar ${updatedPayment.roomCodeSnapshot} — ${updatedPayment.tenantNameSnapshot} (${monthLabel}) · Alasan: ${reason}`,
          entryDate: reversalDate,
          relatedPaymentId: updatedPayment.id,
          reversesEntryId: originalEntry.id,
          createdByUserId: userId,
        },
      });

      return {
        receipt: {
          id: updatedPayment.id,
          receiptCode: updatedPayment.receiptCode,
          billingPeriod: updatedPayment.billingPeriod,
          monthLabel,
          status: "VOIDED",
          amount: updatedPayment.amount,
          paidAtIso: updatedPayment.paidAt.toISOString(),
          voidedAtIso: updatedPayment.voidedAt
            ? updatedPayment.voidedAt.toISOString()
            : now.toISOString(),
          voidReason: updatedPayment.voidReason,
          roomCode: updatedPayment.roomCodeSnapshot,
          tenantName: updatedPayment.tenantNameSnapshot,
          tenantWhatsapp: updatedPayment.tenantWhatsappSnapshot || null,
          kosName: payment.kos.name,
          kosAddress: payment.kos.address,
          ownerName: payment.kos.owner.name,
          utilityModel: payment.kos.utilityModel as UtilityModel,
        },
        reversalEntry: mapLedgerRowToDto(reversal, updatedPayment.receiptCode),
        message: `Kuitansi ${updatedPayment.receiptCode} dibatalkan dan saldo kas dikoreksi.`,
      };
    });
  } catch (err) {
    if (isUniqueReversalError(err)) {
      throw new VoidDomainError(
        `Kuitansi ${receiptCode} sudah pernah dibatalkan sebelumnya.`,
        409
      );
    }
    throw err;
  }
}
