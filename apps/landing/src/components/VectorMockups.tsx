"use client";

import Image from "next/image";
import { Send } from "lucide-react";

export function SolutionPhoneVector() {
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-[#e3dfd6] bg-[#f2efe9] p-4 shadow-[0_8px_24px_-12px_rgba(20,18,16,0.1)] sm:p-6">
      <div className="relative overflow-hidden rounded-xl border border-[#d8d1c5]">
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          <Image
            src="/images/kos-kamar-asli.jpg"
            alt="Kamar kos modern dengan kasur single, meja belajar kayu, dinding hijau, dan kunci pintu bernomor 07"
            fill
            sizes="(max-width: 1024px) 100vw, 540px"
            className="object-cover object-[center_62%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#141210]/45 via-transparent to-transparent"
          />
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-20 max-w-sm overflow-hidden rounded-xl border border-[#181614]/20 bg-white p-4 shadow-[0_14px_32px_-14px_rgba(20,18,16,0.2)] sm:-mt-24">
        <div className="mb-3 flex items-center justify-between border-b border-[#e3dfd6] pb-2.5">
          <div>
            <p className="text-[11px] font-medium text-[#625c54]">BantuKos</p>
            <p className="font-display text-sm font-semibold text-[#181614]">Kos Melati Jaya</p>
          </div>
          <span className="rounded-md bg-[#f2efe9] px-2 py-1 text-[11px] font-medium text-[#181614]">
            12 Kamar
          </span>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-[#e3dfd6] bg-[#faf9f6] p-2.5">
            <p className="text-[#625c54]">Sudah Lunas</p>
            <p className="font-receipt-mono mt-0.5 text-base font-semibold text-[#1e4d3b]">
              9 Kamar
            </p>
          </div>
          <div className="rounded-lg border border-[#dfd2bc] bg-[#f7f1e6] p-2.5">
            <p className="text-[#78572d]">Jatuh Tempo</p>
            <p className="font-receipt-mono mt-0.5 text-base font-semibold text-[#78572d]">
              3 Kamar
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#e3dfd6] bg-[#faf9f6] p-3">
            <div>
              <p className="font-semibold text-[#181614]">Kamar B-01 (Sari)</p>
              <p className="font-receipt-mono mt-0.5 text-xs font-semibold text-[#181614]">
                Rp1.100.000
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#1e4d3b] px-2.5 py-1.5 text-[11px] font-medium text-white">
              <Send className="h-3 w-3" />
              Kirim WA
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#e3dfd6] px-3 py-2.5">
            <div>
              <p className="font-medium text-[#181614]">Kas Kos Bulan Ini</p>
              <p className="text-[11px] text-[#625c54]">Terpisah dari belanja harian</p>
            </div>
            <span className="font-receipt-mono font-semibold text-[#181614]">Rp10.850.000</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

export function ProofReceiptVector() {
  return (
    <div className="rounded-xl border border-[#e3dfd6] bg-white p-4 text-xs shadow-sm">
      <div className="flex items-start justify-between border-b border-dashed border-[#d8d2c7] pb-3">
        <div>
          <p className="font-display font-semibold tracking-tight text-[#181614]">KOS MELATI JAYA</p>
          <p className="text-[#625c54]">Tanda Terima Pembayaran Sewa</p>
        </div>
        <span className="rounded bg-[#1e4d3b] px-2 py-0.5 text-[11px] font-semibold text-white">
          LUNAS
        </span>
      </div>
      <div className="mt-3 space-y-1.5 text-[#625c54]">
        <div className="flex items-baseline justify-between gap-3">
          <span className="shrink-0">No. Kuitansi</span>
          <span className="font-receipt-mono text-right font-medium text-[#181614]">
            BK-2026-041
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="shrink-0">Penghuni</span>
          <span className="text-right font-medium text-[#181614]">
            Sari Wulandari (B-03)
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="shrink-0">Periode Sewa</span>
          <span className="text-right text-[#181614]">Desember 2026</span>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-[#e3dfd6] pt-2 text-[13px] font-semibold text-[#181614]">
          <span className="shrink-0">Total Diterima</span>
          <span className="font-receipt-mono whitespace-nowrap text-[#1e4d3b]">
            Rp1.200.000
          </span>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-[#625c54]">
        Dicatat lewat BantuKos pada 03 Des 2026
      </p>
    </div>
  );
}

export function ProofWhatsAppVector() {
  return (
    <div className="rounded-xl border border-[#e3dfd6] bg-[#edeae3] p-4 text-xs">
      <div className="mb-2.5 flex items-center justify-between border-b border-[#dad4c9] pb-2">
        <span className="font-semibold text-[#181614]">WhatsApp Pribadi Anda</span>
        <span className="font-medium text-[#1e4d3b]">Nomor Asli Pemilik</span>
      </div>
      <div className="ml-auto max-w-[94%] rounded-xl border border-[#dad4c9] bg-white p-3 leading-relaxed text-[#181614] shadow-sm">
        <p>
          Selamat pagi Mas Andi, izin mengingatkan jadwal sewa Kamar A-02 untuk bulan ini sebesar{" "}
          <strong className="font-receipt-mono">Rp1.150.000</strong> (sewa kamar + iuran kebersihan).
        </p>
        <p className="mt-1.5">
          Kalau sudah transfer, kabari saya ya Mas agar langsung saya kirimkan kuitansinya. Terima
          kasih.
        </p>
        <p className="mt-1.5 text-right text-[11px] font-medium text-[#1e4d3b]">
          08.15 WIB - Dibaca
        </p>
      </div>
    </div>
  );
}

export function ProofCashflowVector() {
  return (
    <div className="rounded-xl border border-[#e3dfd6] bg-white p-4 text-xs shadow-sm">
      <div className="mb-3 flex items-center justify-between border-b border-[#e3dfd6] pb-2">
        <span className="font-semibold text-[#181614]">Laporan Kas Kos Bulanan</span>
        <span className="text-[#625c54]">Catatan Khusus Kos</span>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[#faf9f6] px-3 py-2">
          <span className="text-[#625c54]">Sewa Masuk (12 kamar)</span>
          <span className="font-receipt-mono shrink-0 whitespace-nowrap font-semibold text-[#181614]">
            Rp14.400.000
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[#f7f1e6] px-3 py-2">
          <span className="text-[#78572d]">Servis, listrik umum, sampah</span>
          <span className="font-receipt-mono shrink-0 whitespace-nowrap font-semibold text-[#78572d]">
            - Rp650.000
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[#141210] px-3 py-2.5 text-[13px] font-semibold text-white">
          <span>Untung Bersih Kos</span>
          <span className="font-receipt-mono shrink-0 whitespace-nowrap text-[#dec08f]">
            Rp13.750.000
          </span>
        </div>
      </div>
    </div>
  );
}
