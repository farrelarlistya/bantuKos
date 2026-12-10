import type {
  LandingCheckoutRequest,
  LandingCheckoutResponse,
  LandingOrderDetailResponse,
  PromoStatusResponse,
} from "@bantukos/shared";

const DEFAULT_PROMO_END_TIMESTAMP = "2026-12-31T23:59:59+07:00";

export class BantuKosApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:5173").replace(
    /\/+$/,
    ""
  );
}

function getApiBaseUrl(): string {
  return (process.env.BANTUKOS_API_URL || "http://localhost:3001").replace(
    /\/+$/,
    ""
  );
}

function getInternalSecret(): string {
  const configured =
    process.env.INTERNAL_API_SECRET?.trim() ||
    (process.env.NODE_ENV !== "production"
      ? "bantukos-local-internal-secret"
      : "");

  if (!configured) {
    throw new Error("INTERNAL_API_SECRET belum dikonfigurasi pada apps/landing.");
  }

  return configured;
}

export async function fetchPromoStatus(): Promise<PromoStatusResponse> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/public/promo-status`, {
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as PromoStatusResponse;
  } catch (err) {
    console.warn("[BantuKos Landing] Fallback promo-status:", err);
    const quotaLimit = Number(process.env.PROMO_QUOTA_LIMIT || "20") || 20;
    const promoEndTimestamp =
      process.env.PROMO_END_TIMESTAMP || DEFAULT_PROMO_END_TIMESTAMP;
    return {
      quotaLimit,
      paidAnnualPromoCount: 0,
      remainingQuota: quotaLimit,
      promoEndTimestamp,
      promoActive: Date.now() < new Date(promoEndTimestamp).getTime(),
    };
  }
}

export async function createLandingCheckout(
  input: Omit<LandingCheckoutRequest, "whatsapp" | "email"> & {
    whatsapp: string;
    email: string;
  }
): Promise<LandingCheckoutResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/internal/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-internal-secret": getInternalSecret(),
    },
    body: JSON.stringify(input),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as
    | LandingCheckoutResponse
    | { error?: string };

  if (!res.ok) {
    const message =
      "error" in data && data.error
        ? data.error
        : "Gagal memproses pendaftaran pembayaran.";
    throw new BantuKosApiError(res.status, message);
  }

  return data as LandingCheckoutResponse;
}

export async function simulateLandingOrderPaid(
  orderCode: string,
  landingOrigin?: string
): Promise<{
  ok: boolean;
  orderCode: string;
  alreadyPaid: boolean;
  activationUrl: string | null;
} | null> {
  const res = await fetch(
    `${getApiBaseUrl()}/api/internal/orders/${encodeURIComponent(orderCode)}/simulate-paid`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-secret": getInternalSecret(),
      },
      body: JSON.stringify(landingOrigin ? { landingOrigin } : {}),
      cache: "no-store",
    }
  );

  if (res.status === 404) {
    return null;
  }

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    orderCode?: string;
    alreadyPaid?: boolean;
    activationUrl?: string | null;
    error?: string;
  };

  if (!res.ok) {
    throw new BantuKosApiError(
      res.status,
      data.error || "Gagal menjalankan simulasi pembayaran."
    );
  }

  return {
    ok: Boolean(data.ok),
    orderCode: data.orderCode || orderCode,
    alreadyPaid: Boolean(data.alreadyPaid),
    activationUrl: data.activationUrl ?? null,
  };
}

export async function fetchLandingOrder(
  orderCode: string
): Promise<LandingOrderDetailResponse | null> {
  const cleanCode = orderCode.trim();
  if (!cleanCode) return null;

  const res = await fetch(
    `${getApiBaseUrl()}/api/internal/orders/${encodeURIComponent(cleanCode)}`,
    {
      headers: {
        "x-internal-secret": getInternalSecret(),
      },
      cache: "no-store",
    }
  );

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new BantuKosApiError(
      res.status,
      `Gagal mengambil status pesanan (${res.status}).`
    );
  }

  return (await res.json()) as LandingOrderDetailResponse;
}
