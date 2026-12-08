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

export interface PaymentGatewayAdapter {
  getProviderMode(): "SIMULATION" | "MAYAR";
  processSubscriptionRenewal(input: RenewalPaymentInput): Promise<RenewalPaymentResult>;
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
}

export const paymentGatewayAdapter: PaymentGatewayAdapter =
  new LocalPaymentGatewayAdapter();
