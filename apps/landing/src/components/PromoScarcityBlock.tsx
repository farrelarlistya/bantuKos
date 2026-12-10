"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { PromoStatusResponse } from "@bantukos/shared";

interface Props {
  initialStatus: PromoStatusResponse;
  initialNowMs: number;
}

function formatCountdown(targetIso: string, nowMs: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
} {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false };
}

export function PromoScarcityBlock({ initialStatus, initialNowMs }: Props) {
  const [status, setStatus] = useState<PromoStatusResponse>(initialStatus);
  const [nowMs, setNowMs] = useState<number>(initialNowMs);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    fetch("/api/promo-status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PromoStatusResponse | null) => {
        if (data) setStatus(data);
      })
      .catch(() => {
        // Gunakan status awal dari server render
      });

    return () => window.clearInterval(timer);
  }, []);

  const countdown = formatCountdown(status.promoEndTimestamp, nowMs);
  const usedPct = Math.min(
    100,
    Math.round((status.paidAnnualPromoCount / status.quotaLimit) * 100)
  );

  return (
    <div className="rounded-xl border border-[#e3dfd6] bg-[#faf9f6] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-[#181614]">
          {status.promoActive
            ? `Sisa kuota promo: ${status.remainingQuota} dari ${status.quotaLimit} pemilik kos`
            : "Kuota promo gelombang awal Rp249.000 telah terpenuhi"}
        </span>
        <span className="font-receipt-mono rounded-md bg-[#efe7da] px-2.5 py-0.5 text-xs font-semibold text-[#78572d]">
          {status.paidAnnualPromoCount}/{status.quotaLimit} terisi
        </span>
      </div>

      {/* Spring-animated real quota bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e3dfd6]">
        <motion.div
          initial={{ width: "5%" }}
          animate={{ width: `${Math.max(5, usedPct)}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 24 }}
          className="h-full rounded-full bg-[#9a7648]"
        />
      </div>

      {/* Fixed-timestamp countdown */}
      <div className="mt-4 border-t border-[#e3dfd6] pt-4">
        <p className="text-xs font-medium text-[#625c54]">
          {countdown.expired || !status.promoActive
            ? "Periode harga promo gelombang awal telah berakhir. Tarif kembali ke Rp299.000/tahun."
            : "Batas waktu gelombang promo Rp249.000:"}
        </p>
        {!countdown.expired && status.promoActive ? (
          <div className="mt-2.5 grid grid-cols-4 gap-2 text-center">
            {[
              { val: countdown.days, label: "Hari" },
              { val: countdown.hours, label: "Jam" },
              { val: countdown.minutes, label: "Menit" },
              { val: countdown.seconds, label: "Detik" },
            ].map((unit) => (
              <div
                key={unit.label}
                className="rounded-lg border border-[#e3dfd6] bg-white py-2.5"
              >
                <div className="font-receipt-mono text-lg font-semibold text-[#181614] sm:text-xl">
                  {String(unit.val).padStart(2, "0")}
                </div>
                <div className="text-[11px] font-medium text-[#625c54]">{unit.label}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
