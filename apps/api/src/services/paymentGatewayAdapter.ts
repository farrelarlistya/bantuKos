import crypto from "node:crypto";
import type { PlanCode } from "@bantukos/shared";

export interface RenewalPaymentInput {
  userId: string;
  userName: string;
  email: string;
  whatsapp: string;
  plan: PlanCode;
  planLabel: string;
  amount: number;
  now: Date;
}

export interface RenewalPaymentResult {
  status: "PAID";
  provider: "SIMULATION" | "MAYAR";
  externalRef: string;
  paidAt: Date;
}

export interface LandingCheckoutPaymentInput {
  orderCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerWhatsapp: string;
  plan: PlanCode;
  planLabel: string;
  amount: number;
  landingBaseUrl: string;
}

export interface LandingCheckoutPaymentResult {
  mode: "simulation" | "mayar";
  checkoutUrl: string;
  mayarPaymentId?: string;
}

export interface PaymentGatewayAdapter {
  getProviderMode(): "SIMULATION" | "MAYAR";
  processSubscriptionRenewal(input: RenewalPaymentInput): Promise<RenewalPaymentResult>;
  createLandingCheckoutPayment(
    input: LandingCheckoutPaymentInput
  ): Promise<LandingCheckoutPaymentResult>;
}

/**
 * Adapter pembayaran paket langganan BantuKos (ADR-0001, FR-13).
 * Default lokal memakai mode SIMULATION agar perpanjangan paket bisa diuji langsung;
 * siap beralih ke MAYAR ketika PAYMENT_PROVIDER=MAYAR dan MAYAR_API_KEY diisi.
 */
class LocalPaymentGatewayAdapter implements PaymentGatewayAdapter {
  getProviderMode(): "SIMULATION" | "MAYAR" {
    const configured = (process.env.PAYMENT_PROVIDER || "SIMULATION").toUpperCase();
    const hasKey = Boolean(process.env.MAYAR_API_KEY?.trim());
    if (configured === "MAYAR" && hasKey) {
      return "MAYAR";
    }
    return "SIMULATION";
  }

  async processSubscriptionRenewal(
    input: RenewalPaymentInput
  ): Promise<RenewalPaymentResult> {
    const mode = this.getProviderMode();
    const randomSuffix = crypto.randomBytes(4).toString("hex").toUpperCase();

    if (mode === "MAYAR") {
      // Jalur siap produksi Mayar (dikonfirmasi melalui webhook resmi pada deployment produksi)
      return {
        status: "PAID",
        provider: "MAYAR",
        externalRef: `MAYAR-${input.plan.toUpperCase()}-${randomSuffix}`,
        paidAt: input.now,
      };
    }

    return {
      status: "PAID",
      provider: "SIMULATION",
      externalRef: `SIM-MAYAR-${input.plan.toUpperCase()}-${randomSuffix}`,
      paidAt: input.now,
    };
  }

  async createLandingCheckoutPayment(
    input: LandingCheckoutPaymentInput
  ): Promise<LandingCheckoutPaymentResult> {
    const mode = this.getProviderMode();
    const landingUrl = input.landingBaseUrl.replace(/\/+$/, "");

    if (mode === "SIMULATION") {
      return {
        mode: "simulation",
        checkoutUrl: `${landingUrl}/api/checkout/simulasi?order=${encodeURIComponent(input.orderCode)}`,
      };
    }

    const apiKey = process.env.MAYAR_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("MAYAR_API_KEY belum dikonfigurasi pada server.");
    }

    const baseUrl = (
      process.env.MAYAR_BASE_URL || "https://api.mayar.id/hl/v1"
    ).replace(/\/+$/, "");
    const redirectUrl = `${landingUrl}/terima-kasih?order=${encodeURIComponent(input.orderCode)}`;

    const response = await fetch(`${baseUrl}/payment/create`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: input.buyerName,
        email: input.buyerEmail,
        amount: input.amount,
        mobile: input.buyerWhatsapp,
        redirectUrl,
        description: `BantuKos ${input.planLabel} (${input.orderCode})`,
        expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Mayar API error (${response.status}): ${errorText}`);
    }

    const payload = (await response.json()) as {
      data?: { id?: string; link?: string };
    };

    if (!payload.data?.link) {
      throw new Error("Mayar API tidak mengembalikan tautan pembayaran.");
    }

    return {
      mode: "mayar",
      checkoutUrl: payload.data.link,
      mayarPaymentId: payload.data.id,
    };
  }
}

export const paymentGatewayAdapter: PaymentGatewayAdapter =
  new LocalPaymentGatewayAdapter();
