"use client";

import { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  formatRupiah,
  getPricingPlans,
  type CtaPosition,
  type PlanId,
  type VariantId,
} from "@/lib/content";
import { trackMetaEvent } from "@/lib/tracking";

interface Props {
  isOpen: boolean;
  initialPlan: PlanId;
  ctaPosition: CtaPosition;
  variant: VariantId;
  promoActive: boolean;
  bonusesEnabled: boolean;
  onClose: () => void;
}

export function CheckoutModal({
  isOpen,
  initialPlan,
  ctaPosition,
  variant,
  promoActive,
  bonusesEnabled,
  onClose,
}: Props) {
  const plans = getPricingPlans(promoActive, bonusesEnabled);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialPlan);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPlan(initialPlan);
  }, [initialPlan]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const activePlan = plans.find((p) => p.id === selectedPlan) || plans[2];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg("Isi nama Anda minimal 2 huruf agar tercatat di akun.");
      return;
    }
    const digits = whatsapp.replace(/\D/g, "");
    if (digits.length < 9) {
      setErrorMsg("Masukkan nomor WhatsApp aktif (contoh: 081234567890).");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setErrorMsg(
        bonusesEnabled
          ? "Masukkan alamat email aktif untuk cadangan tautan masuk dan bonus."
          : "Masukkan alamat email aktif untuk cadangan tautan masuk akun Anda."
      );
      return;
    }

    setSubmitting(true);
    const eventId = `ic_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    trackMetaEvent(
      "InitiateCheckout",
      {
        value: activePlan.price,
        currency: "IDR",
        content_name: activePlan.name,
        cta_position: ctaPosition,
        variant,
      },
      eventId
    );

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          whatsapp: whatsapp.trim(),
          email: email.trim(),
          plan: selectedPlan,
          variant,
          ctaPosition,
          eventId,
          eventSourceUrl: window.location.href,
        }),
      });

      const data = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.checkoutUrl) {
        throw new Error(
          data.error || "Gagal membuat pembayaran QRIS. Silakan coba lagi sebentar."
        );
      }

      window.location.href = data.checkoutUrl;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi gangguan sambungan saat menyiapkan QRIS. Coba tekan tombol ulang."
      );
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="checkout-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141210]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            key="checkout-sheet"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#e3dfd6] bg-white p-5 shadow-editorial-lg sm:rounded-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#e3dfd6] pb-3.5">
              <div>
                <h3 id="checkout-modal-title" className="font-display text-lg font-medium text-[#181614]">
                  Pilih Paket &amp; Lanjut Pembayaran QRIS
                </h3>
                <p className="mt-0.5 text-xs text-[#625c54]">
                  Akses langsung aktif seketika setelah pembayaran terkonfirmasi.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup jendela pendaftaran"
                className="rounded-lg border border-[#e3dfd6] p-1.5 text-[#625c54] transition-colors hover:bg-[#f2efe9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Pemilihan 3 periode paket */}
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-[#181614]">
                  1. Pilih masa langganan (semua kamar tanpa batas):
                </legend>
                <div className="space-y-2 pt-1">
                  {plans.map((plan) => {
                    const isSelected = plan.id === selectedPlan;
                    return (
                      <label
                        key={plan.id}
                        className={`relative flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                          isSelected
                            ? "border-[#9a7648] bg-[#faf9f6]"
                            : "border-[#e3dfd6] bg-white hover:bg-[#faf9f6]"
                        }`}
                      >
                        {isSelected ? (
                          <motion.span
                            layoutId="checkout-plan-ring"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-[#9a7648]"
                          />
                        ) : null}
                        <div className="relative z-10 flex items-start gap-2.5">
                          <input
                            type="radio"
                            name="plan"
                            value={plan.id}
                            checked={isSelected}
                            onChange={() => setSelectedPlan(plan.id)}
                            className="mt-1 h-4 w-4 accent-[#141210]"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#181614]">
                                {plan.name}
                              </span>
                              {plan.isFeatured ? (
                                <span className="rounded bg-[#efe7da] px-1.5 py-0.5 text-[11px] font-semibold text-[#78572d]">
                                  Paling Hemat
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-xs text-[#625c54]">
                              {plan.includesBonus
                                ? "Termasuk gratis 3 panduan urus penghuni (senilai Rp175.000)"
                                : "Akses penuh semua fitur BantuKos untuk seluruh kamar"}
                            </p>
                          </div>
                        </div>
                        <div className="relative z-10 text-right">
                          {plan.normalPrice ? (
                            <div className="text-xs text-[#625c54] line-through">
                              {formatRupiah(plan.normalPrice)}
                            </div>
                          ) : null}
                          <div className="font-receipt-mono text-sm font-semibold text-[#181614]">
                            {formatRupiah(plan.price)}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Data akun pemilik kos */}
              <div className="space-y-3 border-t border-[#e3dfd6] pt-4">
                <p className="text-sm font-semibold text-[#181614]">
                  2. Data untuk mengaktifkan akun BantuKos Anda:
                </p>
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-medium text-[#181614]"
                  >
                    Nama Anda (atau Nama Kos)
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    placeholder="Contoh: Ibu Ratna"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3dfd6] px-3 py-2.5 text-sm text-[#181614] focus:border-[#9a7648] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-wa"
                    className="block text-xs font-medium text-[#181614]"
                  >
                    Nomor WhatsApp Aktif (dipakai untuk masuk aplikasi nanti)
                  </label>
                  <input
                    id="checkout-wa"
                    type="tel"
                    required
                    placeholder="Contoh: 081234567890"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3dfd6] px-3 py-2.5 text-sm text-[#181614] focus:border-[#9a7648] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-medium text-[#181614]"
                  >
                    {bonusesEnabled
                      ? "Alamat Email (untuk salinan tautan masuk & file bonus)"
                      : "Alamat Email (untuk salinan tautan masuk & aktivasi akun)"}
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    placeholder="Contoh: ratna.kos@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#e3dfd6] px-3 py-2.5 text-sm text-[#181614] focus:border-[#9a7648] focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg ? (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  {errorMsg}
                </motion.div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#141210] px-4 py-3 text-base font-semibold text-white transition-colors hover:bg-[#9a7648] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "Menyiapkan QRIS..."
                  : `Lanjut Bayar QRIS (${formatRupiah(activePlan.price)})`}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[#625c54]">
                <Lock className="h-3.5 w-3.5 text-[#9a7648]" />
                Bisa bayar lewat m-banking, GoPay, OVO, DANA. Garansi 7 hari uang kembali.
              </p>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
