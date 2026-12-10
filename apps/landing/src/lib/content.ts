import {
  ANNUAL_PROMO_PRICE_RUPIAH,
  DEFAULT_FEATURE_FLAGS,
  formatRupiah,
  SUBSCRIPTION_PLANS,
  type PlanCode,
} from "@bantukos/shared";

export { formatRupiah };
export type VariantId = "a" | "b";
export type PlanId = PlanCode;
export type CtaPosition = "cta_1_hero" | "cta_2_benefit" | "cta_3_scarcity" | "cta_4_faq";

export interface PricingPlan {
  id: PlanId;
  name: string;
  durationLabel: string;
  price: number;
  normalPrice?: number;
  monthlyEquivalent: string;
  summary: string;
  includesBonus: boolean;
  isFeatured: boolean;
  buttonLabel: string;
}

export interface HighlightSegment {
  text: string;
  highlight?: boolean;
}

export const BRAND_NAME = "BantuKos";

export const HEADLINE_VARIANTS: Record<
  VariantId,
  { id: VariantId; label: string; headline: HighlightSegment[]; subheadline: string }
> = {
  a: {
    id: "a",
    label: "Varian A (Kekurangan + Kelebihan)",
    headline: [
      { text: "Masih Pusing Rekap Buku Kos Manual? " },
      { text: "Rapikan Tagihan & Kas", highlight: true },
      { text: " Cukup Pakai HP" },
    ],
    subheadline:
      "Temukan cara lebih tenang dan tertata mengelola kos Anda bersama BantuKos.",
  },
  b: {
    id: "b",
    label: "Varian B (Harapan + Kelebihan)",
    headline: [
      { text: "Tagihan Beres, " },
      { text: "Untung Kos Jelas", highlight: true },
      { text: " Cukup 1 Klik WA." },
    ],
    subheadline:
      "Temukan cara lebih tenang dan tertata mengelola kos Anda bersama BantuKos.",
  },
};

export const UTILITY_MODELS = [
  "Listrik Token (Token Mandiri)",
  "Listrik Masuk Harga Sewa",
] as const;

export const VIDEO_SECTION = {
  introPrefix: "Perhatikan ",
  introHighlight: "video ringkas",
  introSuffix: " berikut:",
  caption:
    "Cek kamar jatuh tempo, kirim tagihan plus kuitansi ke WA dalam 1 klik. Langsung dibuka dari HP.",
};

export const PROBLEMS_SECTION: {
  heading: HighlightSegment[];
  items: HighlightSegment[][];
  closing: string;
} = {
  heading: [
    { text: "Masih sering ngalamin " },
    { text: "masalah", highlight: true },
    { text: " seperti bapak di awal video?" },
  ],
  items: [
    [
      { text: "Sering " },
      { text: "kecolongan telat nagih", highlight: true },
      { text: " karena tanggal bayar tiap kamar beda?" },
    ],
    [
      { text: "Sungkan dan capek", highlight: true },
      { text: " ngetik pesan tagihan satu-satu ke WA penghuni?" },
    ],
    [
      { text: "Bukti transfer tenggelam", highlight: true },
      { text: " di chat WA atau " },
      { text: "kuitansi kertas hilang", highlight: true },
      { text: "?" },
    ],
    [
      { text: "Kamar penuh terus, tapi " },
      { text: "uang sewa habis kecampur", highlight: true },
      { text: " belanja harian?" },
    ],
    [
      { text: "Biaya servis keran, perbaikan kamar, atau listrik umum " },
      { text: "sering lupa dicatat", highlight: true },
      { text: "?" },
    ],
  ],
  closing:
    "Kalau dua saja sering kejadian di kos Anda, cara catatnya yang perlu dirapikan.",
};

export const SOLUTIONS_SECTION: {
  heading: HighlightSegment[];
  differentiators: { title: string; detail: string }[];
} = {
  heading: [
    { text: "BantuKos", highlight: true },
    { text: " membantu Anda menata semua catatan sewa dan kas kos langsung dari HP." },
  ],
  differentiators: [
    {
      title: "Mengikuti aturan kos Anda",
      detail:
        "Pas untuk kos listrik token mandiri maupun listrik masuk harga sewa, tinggal pakai sesuai aturan kos Anda.",
    },
    {
      title: "Tagihan dari nomor WA Anda sendiri",
      detail:
        "Pesan sopan dan kuitansi rapi terkirim langsung dari WA pribadi Anda.",
    },
  ],
};

export const BENEFITS_SECTION: {
  heading: HighlightSegment[];
  items: {
    number: number;
    title: string;
    segments: HighlightSegment[];
  }[];
} = {
  heading: [
    { text: "Ini yang " },
    { text: "langsung beres", highlight: true },
    { text: " pas pakai BantuKos:" },
  ],
  items: [
    {
      number: 1,
      title: "Jatuh tempo langsung kelihatan",
      segments: [
        { text: "Cek warna kamar jatuh tempo hari ini dan yang lunas. " },
        { text: "Tidak ada lagi uang sewa terlewat.", highlight: true },
      ],
    },
    {
      number: 2,
      title: "Nagih sopan cukup 1 klik",
      segments: [
        { text: "Pesan tagihan lengkap siap di WA pribadi Anda, " },
        { text: "tinggal kirim tanpa rasa sungkan.", highlight: true },
      ],
    },
    {
      number: 3,
      title: "Kuitansi rapi atas nama kos",
      segments: [
        { text: "Sekali catat bayar, kuitansi langsung jadi dan " },
        { text: "riwayat tersimpan aman selamanya.", highlight: true },
      ],
    },
    {
      number: 4,
      title: "Kas kos pisah dari uang pribadi",
      segments: [
        { text: "Uang sewa dan biaya servis tercatat khusus, " },
        { text: "untung bersih tiap bulan akhirnya terasa.", highlight: true },
      ],
    },
    {
      number: 5,
      title: "Satu akun untuk seluruh kamar",
      segments: [
        { text: "Punya 4 maupun 35 kamar sekaligus, " },
        { text: "biayanya tetap sama tanpa takut membengkak.", highlight: true },
      ],
    },
    {
      number: 6,
      title: "Dibantu tim kami lewat WA",
      segments: [
        { text: "Bingung saat isi data kamar pertama kali? " },
        { text: "Tim kami siap pandu sampai benar-benar bisa.", highlight: true },
      ],
    },
  ],
};

export const SOCIAL_PROOF_SECTION: {
  heading: HighlightSegment[];
  items: { id: string; title: string; caption: string }[];
} = {
  heading: [
    { text: "Seperti ini hasil yang nanti keluar " },
    { text: "di HP Anda", highlight: true },
    { text: ":" },
  ],
  items: [
    {
      id: "kuitansi",
      title: "Kuitansi Resmi Atas Nama Kos Anda",
      caption: "Langsung jadi dan siap kirim begitu pembayaran dicatat.",
    },
    {
      id: "whatsapp",
      title: "Pesan Tagihan Lewat WA Pribadi",
      caption: "Teks tagihan sopan terisi otomatis di WhatsApp Anda sendiri.",
    },
    {
      id: "kas",
      title: "Laporan Kas Kos Bulanan",
      caption: "Uang sewa dan biaya perawatan terpisah jelas dari belanja pribadi.",
    },
  ],
};

export const BONUSES_SECTION: {
  heading: HighlightSegment[];
  intro: string;
  items: {
    slug: string;
    number: number;
    title: string;
    valueLabel: string;
    description: string;
  }[];
} = {
  heading: [
    { text: "Plus, " },
    { text: "3 Panduan Urus Penghuni", highlight: true },
    { text: " Siap Pakai (Senilai Rp175.000)" },
  ],
  intro: "Gratis untuk Paket 6 Bulan dan Paket 1 Tahun:",
  items: [
    {
      slug: "checklist-serah-terima-kamar",
      number: 1,
      title: "Checklist Serah Terima Kamar Anti Debat Deposit",
      valueLabel: "Senilai Rp65.000",
      description: "Daftar cek kondisi kamar sebagai pegangan sebelum balikkan deposit.",
    },
    {
      slug: "tata-tertib-perjanjian-kos",
      number: 2,
      title: "Draf Tata Tertib dan Perjanjian Sewa Kos 1 Halaman",
      valueLabel: "Senilai Rp60.000",
      description: "Aturan tamu, info pindah, dan deposit siap cetak.",
    },
    {
      slug: "panduan-cas-elektronik-penyesuaian-sewa",
      number: 3,
      title: "Panduan Hitung Cas Elektronik dan Penyesuaian Tarif Sewa",
      valueLabel: "Senilai Rp50.000",
      description: "Patokan cas kulkas atau penanak nasi plus contoh chat naikkan tarif.",
    },
  ],
};

export function getPricingPlans(
  promoActive: boolean,
  bonusesEnabled: boolean = DEFAULT_FEATURE_FLAGS.bonuses
): PricingPlan[] {
  return [
    {
      id: "monthly",
      name: SUBSCRIPTION_PLANS.monthly.label,
      durationLabel: "1 bulan",
      price: SUBSCRIPTION_PLANS.monthly.priceRupiah,
      monthlyEquivalent: "Rp35.000 / bulan",
      summary: "Coba per bulan untuk seluruh kamar kos Anda.",
      includesBonus: false,
      isFeatured: false,
      buttonLabel: "Pilih Paket 1 Bulan Sekarang",
    },
    {
      id: "semiannual",
      name: SUBSCRIPTION_PLANS.semiannual.label,
      durationLabel: "6 bulan",
      price: SUBSCRIPTION_PLANS.semiannual.priceRupiah,
      monthlyEquivalent: "Setara Rp27.500/bln",
      summary: bonusesEnabled
        ? "Lebih hemat + gratis 3 panduan urus penghuni."
        : "Lebih hemat untuk 6 bulan penuh, semua kamar tanpa batas.",
      includesBonus: bonusesEnabled,
      isFeatured: false,
      buttonLabel: "Pilih Paket 6 Bulan Sekarang",
    },
    {
      id: "annual",
      name: SUBSCRIPTION_PLANS.annual.label,
      durationLabel: "12 bulan",
      price: promoActive ? ANNUAL_PROMO_PRICE_RUPIAH : SUBSCRIPTION_PLANS.annual.priceRupiah,
      normalPrice: promoActive ? SUBSCRIPTION_PLANS.annual.priceRupiah : undefined,
      monthlyEquivalent: promoActive
        ? "Cuma Rp20 ribuan/bln (kurang dari Rp700/hari)"
        : "Setara Rp24.900/bln",
      summary: bonusesEnabled
        ? "Paling hemat + gratis 3 panduan urus penghuni."
        : "Paling hemat untuk 1 tahun penuh, semua kamar tanpa batas.",
      includesBonus: bonusesEnabled,
      isFeatured: true,
      buttonLabel: promoActive
        ? "Ambil Paket 1 Tahun Sekarang"
        : "Pilih Paket 1 Tahun Sekarang",
    },
  ];
}

export const GUARANTEE_COPY: {
  title: string;
  points: HighlightSegment[][];
} = {
  title: "Garansi 7 Hari Coba Tanpa Risiko",
  points: [
    [
      { text: "Coba langsung masukkan data kamar dan tagih penghuni selama " },
      { text: "7 hari penuh", highlight: true },
      { text: "." },
    ],
    [
      { text: "Kalau dirasa belum membantu, cukup kabari lewat WA dan " },
      { text: "uang kembali utuh 100%", highlight: true },
      { text: "." },
    ],
    [
      { text: "Tanpa potong saldo otomatis", highlight: true },
      { text: " setelah masa paket selesai, keputusan lanjut sepenuhnya di tangan Anda." },
    ],
  ],
};

export function getDeliverablesRecap(
  bonusesEnabled: boolean = DEFAULT_FEATURE_FLAGS.bonuses
): string[] {
  return [
    "Akses penuh BantuKos untuk seluruh kamar kos Anda",
    "Jatuh tempo, tagih WA 1 klik, kuitansi rapi, & kas terpisah",
    ...(bonusesEnabled
      ? ["Gratis 3 panduan urus kos (Paket 6 Bulan & 1 Tahun)"]
      : []),
    "Pendampingan awal lewat WA sampai siap pakai",
  ];
}

export const DELIVERABLES_RECAP = getDeliverablesRecap(true);

export const FAQ_ITEMS = [
  {
    q: "1. Saya kurang paham HP, apakah sulit pakainya?",
    a: "Simpel seperti catatan biasa. Login pakai Nomor WA dan 6 angka PIN, dan tim kami siap pandu lewat WA.",
  },
  {
    q: "2. Kos saya pakai listrik token mandiri atau listrik masuk sewa, tetap cocok?",
    a: "Cocok sekali. BantuKos memang dirancang untuk kos listrik token mandiri maupun listrik masuk harga sewa, langsung fokus ke jadwal bayar, tagih WA, kuitansi, dan kas kos.",
  },
  {
    q: "3. Kalau ganti HP atau HP rusak, catatannya hilang?",
    a: "Aman. Masuk lagi di HP baru pakai Nomor WA dan PIN 6 angka Anda, semua catatan langsung muncul lagi.",
  },
  {
    q: "4. Lewat masa paket nanti saldo kepotong otomatis?",
    a: "Tidak ada potong saldo otomatis. Kami kirim pengingat sebelum habis, keputusan lanjut sepenuhnya di tangan Anda.",
  },
  {
    q: "5. Garansi 7 hari uang kembali benar-benar gampang?",
    a: "Benar. Coba 7 hari penuh; kalau dirasa tidak cocok, chat kami lewat WA dan dana kami kembalikan utuh 100%.",
  },
];
