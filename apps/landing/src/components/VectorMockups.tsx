"use client";

import Image from "next/image";

export interface ProofArtworkProps {
  variant?: "card" | "lightbox";
}

function MobileProofFrame({
  src,
  alt,
  variant = "card",
}: {
  src: string;
  alt: string;
  variant?: "card" | "lightbox";
}) {
  if (variant === "lightbox") {
    return (
      <div className="mx-auto w-fit overflow-hidden rounded-[28px] border-[5px] border-[#181614] bg-[#181614] shadow-[0_18px_40px_-14px_rgba(20,18,16,0.35)]">
        <Image
          src={src}
          alt={alt}
          width={780}
          height={1688}
          sizes="360px"
          className="block max-h-[64vh] w-auto rounded-[23px] object-contain"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[230px] overflow-hidden rounded-[26px] border-[5px] border-[#181614] bg-[#181614] shadow-[0_14px_30px_-14px_rgba(20,18,16,0.32)]">
      <Image
        src={src}
        alt={alt}
        width={780}
        height={1688}
        sizes="(max-width: 768px) 230px, 240px"
        className="block h-auto w-full rounded-[21px]"
      />
    </div>
  );
}

export function SolutionPhoneVector() {
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-[#e3dfd6] bg-[#f2efe9] px-5 py-7 shadow-[0_8px_24px_-12px_rgba(20,18,16,0.1)] sm:px-8 sm:py-9">
      <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-[34px] border-[6px] border-[#181614] bg-[#181614] shadow-[0_24px_56px_-18px_rgba(20,18,16,0.38)] sm:max-w-[320px]">
        <Image
          src="/images/app-mobile-beranda.png"
          alt="Tampilan layar Beranda aplikasi BantuKos di HP menampilkan ringkasan kas bulan ini, status jatuh tempo kamar, dan tombol kirim tagihan WhatsApp"
          width={780}
          height={1688}
          sizes="(max-width: 768px) 300px, 320px"
          className="block h-auto w-full rounded-[28px]"
        />
      </div>
    </figure>
  );
}

export function ProofReceiptVector({ variant = "card" }: ProofArtworkProps) {
  return (
    <MobileProofFrame
      src="/images/app-mobile-kuitansi.png"
      alt="Tampilan mobile halaman kuitansi resmi BantuKos atas nama Kos Melati Jaya dengan status lunas dan tombol unduh PDF"
      variant={variant}
    />
  );
}

export function ProofWhatsAppVector({ variant = "card" }: ProofArtworkProps) {
  return (
    <MobileProofFrame
      src="/images/app-mobile-tagih-wa.png"
      alt="Tampilan mobile modal kirim tagihan WhatsApp otomatis satu klik di aplikasi BantuKos"
      variant={variant}
    />
  );
}

export function ProofCashflowVector({ variant = "card" }: ProofArtworkProps) {
  return (
    <MobileProofFrame
      src="/images/app-mobile-kas.png"
      alt="Tampilan mobile Buku Kas Kos bulanan di aplikasi BantuKos menampilkan untung bersih, sewa masuk, dan pengeluaran"
      variant={variant}
    />
  );
}
