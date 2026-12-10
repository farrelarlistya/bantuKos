import { addDays } from "./date.js";
import type { UtilityModel } from "./schemas.js";

export type PlanCode = "monthly" | "semiannual" | "annual";

export interface SubscriptionPlanSpec {
  code: PlanCode;
  label: string;
  durationDays: number;
  priceRupiah: number;
}

export const SUBSCRIPTION_PLANS: Record<PlanCode, SubscriptionPlanSpec> = {
  monthly: {
    code: "monthly",
    label: "Paket 1 Bulan",
    durationDays: 30,
    priceRupiah: 35000,
  },
  semiannual: {
    code: "semiannual",
    label: "Paket 6 Bulan",
    durationDays: 180,
    priceRupiah: 165000,
  },
  annual: {
    code: "annual",
    label: "Paket 1 Tahun",
    durationDays: 365,
    priceRupiah: 299000,
  },
};

export const ANNUAL_PROMO_PRICE_RUPIAH = 249000;

export function resolveCheckoutPlanPrice(
  plan: PlanCode,
  promoActive: boolean
): { amount: number; isPromoAnnual: boolean } {
  if (plan === "annual" && promoActive) {
    return { amount: ANNUAL_PROMO_PRICE_RUPIAH, isPromoAnnual: true };
  }
  return { amount: SUBSCRIPTION_PLANS[plan].priceRupiah, isPromoAnnual: false };
}

export type SubscriptionState = "ACTIVE" | "EXPIRING_SOON" | "EXPIRED";

export interface SubscriptionEvaluation {
  state: SubscriptionState;
  daysRemaining: number;
  isReadOnly: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function evaluateSubscriptionStatus(
  activeUntil: Date,
  now: Date
): SubscriptionEvaluation {
  const diffMs = activeUntil.getTime() - now.getTime();
  if (diffMs < 0) {
    return {
      state: "EXPIRED",
      daysRemaining: 0,
      isReadOnly: true,
    };
  }

  const daysRemaining = Math.ceil(diffMs / MS_PER_DAY);
  if (daysRemaining <= 7) {
    return {
      state: "EXPIRING_SOON",
      daysRemaining,
      isReadOnly: false,
    };
  }

  return {
    state: "ACTIVE",
    daysRemaining,
    isReadOnly: false,
  };
}

/**
 * Menghitung tanggal activeUntil baru saat perpanjangan paket (FR-13 & FR-14).
 * Jika paket masih aktif, durasi ditambahkan setelah activeUntil saat ini;
 * jika sudah berakhir, durasi dihitung mulai dari tanggal server sekarang (ClockService).
 */
export function calculateExtendedActiveUntil(
  currentActiveUntil: Date,
  now: Date,
  plan: PlanCode
): Date {
  const durationDays = SUBSCRIPTION_PLANS[plan].durationDays;
  const baseDate =
    currentActiveUntil.getTime() > now.getTime() ? currentActiveUntil : now;
  return addDays(baseDate, durationDays);
}

const PLAN_RANK: Record<PlanCode, number> = {
  monthly: 1,
  semiannual: 2,
  annual: 3,
};

/**
 * Menentukan kode paket tersimpan setelah penambahan masa aktif (Opsi A).
 * Jika masa paket sudah berakhir, kode paket mengikuti paket baru yang diaktifkan.
 * Jika akun masih aktif, kode paket tidak pernah diturunkan ke durasi lebih pendek.
 */
export function resolveEffectivePlan(
  currentPlan: PlanCode,
  currentActiveUntil: Date,
  now: Date,
  addedPlan: PlanCode
): PlanCode {
  if (currentActiveUntil.getTime() <= now.getTime()) {
    return addedPlan;
  }
  return PLAN_RANK[addedPlan] >= PLAN_RANK[currentPlan] ? addedPlan : currentPlan;
}

export function getUtilityReceiptNote(utilityModel?: UtilityModel): string {
  return utilityModel === "MASUK_SEWA"
    ? "Sewa kamar (termasuk listrik)"
    : "Sewa kamar (listrik token mandiri)";
}

export function getUtilityRoomRentHint(utilityModel?: UtilityModel): string {
  return utilityModel === "MASUK_SEWA"
    ? "Tarif sewa kamar sudah termasuk listrik (angka bulat)"
    : "Tarif sewa kamar di luar token listrik (angka bulat)";
}

export function hasBonusAccess(plan: PlanCode): boolean {
  return plan === "semiannual" || plan === "annual";
}
