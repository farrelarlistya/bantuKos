"use client";

import { useEffect } from "react";
import { formatWhatsappLocal } from "@bantukos/shared";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  KeyRound,
  MessageCircle,
  Printer,
} from "lucide-react";
import { BONUSES_SECTION, BRAND_NAME, formatRupiah } from "@/lib/content";
import { trackMetaEvent } from "@/lib/tracking";

interface Props {
  orderCode: string;
  name: string;
  whatsapp: string;
  planLabel: string;
  amount: number;
  status: "PENDING" | "PAID";
  hasBonus: boolean;
  hasPin: boolean;
  isExistingAccount: boolean;
  activationUrl: string | null;
  loginUrl: string;
  isSimulation: boolean;
  whatsappCs: string;
  variant: string;
}

export function TerimaKasihClient({
  orderCode,
  name,
  whatsapp,
  planLabel,
  amount,
  status,
  hasBonus,
  hasPin,
  isExistingAccount,
  activationUrl,
  loginUrl,
  isSimulation,
  whatsappCs,
  variant,
}: Props) {
  useEffect(() => {
    if (status === "PAID") {
      trackMetaEvent(
        "Purchase",
        {
          value: amount,
          currency: "IDR",
          content_name: planLabel,
          variant,
        },
        `pur_${orderCode}`
      );
    }
  }, [status, amount, planLabel, variant, orderCode]);

  const waHelpHref = `https://wa.me/${whatsappCs}?text=${encodeURIComponent(
    `Halo tim ${BRAND_NAME}, saya ${name} (Kode Pesanan: ${orderCode}) sudah mendaftar dan ingin dibantu pengaturan awal.`
  )}`;

  if (status !== "PAID") {
    return (
      <div className="rounded-2xl border border-[#d7e2dc] bg-white p-6 text-center">
        <h1 className="text-xl font-bold text-[#13221b]">
          Menunggu Konfirmasi Pembayaran QRIS
        </h1>
        <p className="mt-2 text-sm text-[#475a51]">
          Pesanan{" "}
          <span className="font-receipt-mono font-bold">{orderCode}</span> masih
          menunggu notifikasi lunas dari sistem pembayaran. Jika Anda baru saja
          menyelesaikan transfer QRIS, tunggu beberapa detik lalu muat ulang
          halaman ini.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-bold text-white hover:bg-[#166534]"
        >
          Muat Ulang Status Pembayaran
        </button>
      </div>
    );
  }

  const displayWhatsapp = whatsapp ? formatWhatsappLocal(whatsapp) : "-";
  const stepOneTitle =
    hasPin && isExistingAccount
      ? "Langkah 1: Lanjutkan ke Aplikasi BantuKos"
      : "Langkah 1: Aktifkan Akun & Atur PIN 6 Angka";

  return (
    <div className="space-y-6">
      {isSimulation ? (
        <div className="rounded-xl border border-amber-300 bg-[#fef3c7] px-4 py-3 text-xs font-medium text-[#92400e]">
          Mode Simulasi Lokal: Transaksi ditandai lunas secara simulasi karena
          kunci API Mayar belum diisi pada pengaturan server.
        </div>
      ) : null}

      {/* Ringkasan Lunas */}
      <div className="rounded-2xl border border-[#15803d]/40 bg-[#f2f7f4] p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-[#15803d]" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#13221b]">
              Pembayaran Diterima, Selamat Datang {name}
            </h1>
            <p className="mt-1 text-sm text-[#475a51]">
              Kode Pesanan:{" "}
              <span className="font-receipt-mono font-semibold">
                {orderCode}
              </span>{" "}
              | {planLabel} (
              <span className="font-receipt-mono">{formatRupiah(amount)}</span>)
            </p>
          </div>
        </div>
      </div>

      {/* Langkah 1: Aktivasi & Masuk Langsung ke PWA */}
      <section className="rounded-2xl border border-[#d7e2dc] bg-white p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#15803d]" />
          <h2 className="text-lg font-bold text-[#13221b]">{stepOneTitle}</h2>
        </div>

        {activationUrl ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-[#475a51]">
              {hasPin && isExistingAccount
                ? `Masa aktif paket untuk WhatsApp ${displayWhatsapp} sudah bertambah. Salinan tautan juga dikirim ke email Anda.`
                : `Tekan tombol di bawah untuk mengatur PIN 6 angka dan profil kos untuk WhatsApp ${displayWhatsapp}. Salinan tautan juga dikirim ke email Anda.`}
            </p>
            <a
              href={activationUrl}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#166534]"
            >
              <span>
                {hasPin && isExistingAccount
                  ? "Buka Aplikasi BantuKos Sekarang"
                  : "Atur PIN & Mulai Pakai BantuKos"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-[#475a51]">
              Akun Anda ({displayWhatsapp}) sudah aktif. Masuk kapan saja memakai
              Nomor WhatsApp dan PIN 6 angka Anda.
            </p>
            <a
              href={loginUrl}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#166534]"
            >
              <span>Masuk ke Aplikasi BantuKos</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        )}
      </section>

      {/* Langkah 2: 3 Bonus Panduan (Khusus Paket 6 Bulan & 1 Tahun) */}
      {hasBonus ? (
        <section className="rounded-2xl border border-[#d7e2dc] bg-white p-6">
          <h2 className="text-lg font-bold text-[#13221b]">
            Langkah 2: Buka &amp; Cetak 3 Panduan Bonus Anda
          </h2>
          <p className="mt-1 text-sm text-[#475a51]">
            Salinan tautan juga dikirim ke email, dan isi ketiga panduan bisa
            Anda sesuaikan kapan saja di dalam aplikasi BantuKos (menu Akun).
          </p>

          <div className="mt-4 space-y-3">
            {BONUSES_SECTION.items.map((bonus) => (
              <div
                key={bonus.slug}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#d7e2dc] bg-[#f2f7f4] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-bold text-[#13221b]">
                    {bonus.number}. {bonus.title}
                  </p>
                  <p className="text-xs text-[#475a51]">{bonus.valueLabel}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <a
                    href={`/api/bonus/${bonus.slug}?order=${encodeURIComponent(orderCode)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#13221b] ring-1 ring-[#d7e2dc] hover:bg-[#f2f7f4]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Buka &amp; Cetak
                  </a>
                  <a
                    href={`/api/bonus/${bonus.slug}?order=${encodeURIComponent(orderCode)}&mode=download`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#15803d] px-3 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Langkah 3: Bantuan Pendampingan WhatsApp */}
      <section className="rounded-2xl border border-[#d7e2dc] bg-[#f2f7f4] p-5 text-center">
        <p className="text-sm font-semibold text-[#13221b]">
          Butuh dibantu memasukkan daftar kamar kos pertama kali?
        </p>
        <a
          href={waHelpHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#15803d] bg-white px-4 py-2.5 text-sm font-bold text-[#15803d] hover:bg-[#f2f7f4]"
        >
          <MessageCircle className="h-4 w-4" />
          Chat Tim Pendamping via WhatsApp
        </a>
      </section>
    </div>
  );
}
