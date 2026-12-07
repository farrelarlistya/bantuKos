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
