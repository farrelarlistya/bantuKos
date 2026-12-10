import { formatMonthYearId } from "./date.js";
import { formatRupiah } from "./money.js";

export function normalizeWhatsapp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function isValidIndonesianWhatsapp(phone: string): boolean {
  const normalized = normalizeWhatsapp(phone);
  return /^628\d{7,12}$/.test(normalized);
}

export function formatWhatsappLocal(phone: string): string {
  const normalized = normalizeWhatsapp(phone);
  if (normalized.startsWith("62")) {
    return `0${normalized.slice(2)}`;
  }
  return normalized;
}

export interface RentReminderParams {
  tenantName: string;
  roomCode: string;
  kosName: string;
  billingPeriod: string;
  monthlyRent: number;
  dueDay: number;
  utilityModel?: "TOKEN_MANDIRI" | "MASUK_SEWA";
}

export function buildRentReminderMessage(params: RentReminderParams): string {
  const monthLabel = formatMonthYearId(params.billingPeriod);
  const rentText = formatRupiah(params.monthlyRent);
  const kosContext =
    params.utilityModel === "MASUK_SEWA"
      ? `${params.kosName}, termasuk listrik`
      : params.kosName;

  return [
    `Halo ${params.tenantName}, izin mengingatkan jadwal sewa Kamar ${params.roomCode} (${kosContext}) untuk bulan ${monthLabel} sebesar ${rentText} (jatuh tempo tanggal ${params.dueDay}).`,
    "",
    "Kalau sudah transfer, kabari saya ya agar langsung saya catat dan kirimkan kuitansinya. Terima kasih.",
  ].join("\n");
}

export function buildRentReminderWaUrl(
  tenantWhatsapp: string,
  params: RentReminderParams
): string {
  const normalized = normalizeWhatsapp(tenantWhatsapp);
  const message = buildRentReminderMessage(params);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export interface ReceiptShareParams {
  tenantName: string;
  roomCode: string;
  kosName: string;
  billingPeriod: string;
  amount: number;
  receiptCode: string;
  receiptUrl: string;
}

export function buildReceiptShareMessage(params: ReceiptShareParams): string {
  const monthLabel = formatMonthYearId(params.billingPeriod);
  const amountText = formatRupiah(params.amount);

  return [
    `Halo ${params.tenantName}, terima kasih sudah melunasi sewa Kamar ${params.roomCode} (${params.kosName}) untuk bulan ${monthLabel} sebesar ${amountText}.`,
    "",
    `Nomor Kuitansi: ${params.receiptCode}`,
    `Lihat & unduh kuitansi PDF resmi di sini: ${params.receiptUrl}`,
  ].join("\n");
}

export function buildReceiptShareWaUrl(
  tenantWhatsapp: string,
  params: ReceiptShareParams
): string {
  const normalized = normalizeWhatsapp(tenantWhatsapp);
  const message = buildReceiptShareMessage(params);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
