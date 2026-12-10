import { z } from "zod";
import { PlanCodeSchema, UtilityModelSchema, type UtilityModel } from "./schemas.js";

export const BonusSlugSchema = z.enum([
  "checklist-serah-terima-kamar",
  "tata-tertib-perjanjian-kos",
  "panduan-cas-elektronik-penyesuaian-sewa",
]);
export type BonusSlug = z.infer<typeof BonusSlugSchema>;

export interface BonusCatalogItem {
  slug: BonusSlug;
  number: 1 | 2 | 3;
  title: string;
  shortDescription: string;
  valueLabel: string;
}

export const BONUS_CATALOG: ReadonlyArray<BonusCatalogItem> = [
  {
    slug: "checklist-serah-terima-kamar",
    number: 1,
    title: "Checklist Serah Terima Kamar Anti Debat Deposit",
    shortDescription:
      "Daftar periksa kondisi kamar, kunci, barang tambahan, dan kesepakatan deposit siap cetak.",
    valueLabel: "Senilai Rp65.000",
  },
  {
    slug: "tata-tertib-perjanjian-kos",
    number: 2,
    title: "Tata Tertib dan Kesepakatan Sewa Kos",
    shortDescription:
      "Aturan jam tenang, tamu, kebersihan, pindah keluar, dan tanda tangan penghuni baru.",
    valueLabel: "Senilai Rp60.000",
  },
  {
    slug: "panduan-cas-elektronik-penyesuaian-sewa",
    number: 3,
    title: "Panduan Hitung Cas Elektronik & Penyesuaian Tarif",
    shortDescription:
      "Patokan biaya alat listrik tambahan dan contoh pesan WhatsApp kenaikan tarif yang sopan.",
    valueLabel: "Senilai Rp50.000",
  },
];

export const ChecklistItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1, "Nama perlengkapan wajib diisi.").max(100),
  defaultCondition: z.string().trim().max(80).default("Baik"),
  notePlaceholder: z.string().trim().max(100).default(""),
});

export const ChecklistExtraElectronicSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1, "Nama perangkat wajib diisi.").max(80),
  feeHint: z.string().trim().max(40).default("Rp50.000/bln"),
});

export const ChecklistBonusContentSchema = z.object({
  noticeDaysLabel: z
    .string()
    .trim()
    .min(1, "Batas hari kabar pindah wajib diisi.")
    .max(40)
    .default("14 hari"),
  checklistItems: z
    .array(ChecklistItemSchema)
    .min(1, "Minimal 1 item perlengkapan kamar wajib ada.")
    .max(40),
  extraElectronics: z.array(ChecklistExtraElectronicSchema).max(20),
  depositTerms: z
    .array(z.string().trim().min(3, "Poin kesepakatan minimal 3 karakter.").max(400))
    .min(1, "Minimal 1 poin kesepakatan deposit wajib ada.")
    .max(10),
});
export type ChecklistBonusContent = z.infer<typeof ChecklistBonusContentSchema>;

export const HouseRuleItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2, "Judul aturan minimal 2 karakter.").max(100),
  body: z.string().trim().min(5, "Isi aturan minimal 5 karakter.").max(800),
});

export const HouseRulesBonusContentSchema = z.object({
  cityName: z.string().trim().max(60).default(""),
  quietHour: z.string().trim().min(1, "Jam tenang malam wajib diisi.").max(40),
  guestCurfew: z.string().trim().min(1, "Batas jam tamu wajib diisi.").max(40),
  overnightFee: z.string().trim().max(60).default("Rp25.000 / malam"),
  noticeDaysLabel: z
    .string()
    .trim()
    .min(1, "Batas hari kabar pindah wajib diisi.")
    .max(40),
  rules: z
    .array(HouseRuleItemSchema)
    .min(1, "Minimal 1 pasal aturan wajib ada.")
    .max(20),
});
export type HouseRulesBonusContent = z.infer<typeof HouseRulesBonusContentSchema>;

export const ElectronicFeeItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  device: z.string().trim().min(1, "Nama perangkat wajib diisi.").max(80),
  usageEstimate: z.string().trim().max(100).default(""),
  recommendedFee: z.string().trim().min(1, "Patokan cas wajib diisi.").max(80),
});

export const GuideTipItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2, "Judul tips minimal 2 karakter.").max(120),
  detail: z.string().trim().min(5, "Penjelasan tips minimal 5 karakter.").max(400),
});

export const GuideWaTemplateSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2, "Judul pesan WA minimal 2 karakter.").max(100),
  message: z.string().trim().min(10, "Isi pesan WA minimal 10 karakter.").max(1500),
});

export const ElectronicsGuideBonusContentSchema = z.object({
  tariffReferenceNote: z
    .string()
    .trim()
    .min(5, "Catatan acuan tarif minimal 5 karakter.")
    .max(300),
  electronicFees: z
    .array(ElectronicFeeItemSchema)
    .min(1, "Minimal 1 perangkat wajib ada.")
    .max(20),
  tips: z
    .array(GuideTipItemSchema)
    .min(1, "Minimal 1 tips wajib ada.")
    .max(10),
  waTemplates: z
    .array(GuideWaTemplateSchema)
    .min(1, "Minimal 1 contoh pesan WA wajib ada.")
    .max(6),
});
export type ElectronicsGuideBonusContent = z.infer<
  typeof ElectronicsGuideBonusContentSchema
>;

export type BonusContent =
  | ChecklistBonusContent
  | HouseRulesBonusContent
  | ElectronicsGuideBonusContent;

export const BonusListItemSchema = z.object({
  slug: BonusSlugSchema,
  number: z.number().int(),
  title: z.string(),
  shortDescription: z.string(),
  valueLabel: z.string(),
  isCustomized: z.boolean(),
  updatedAtIso: z.string().nullable(),
});
export type BonusListItem = z.infer<typeof BonusListItemSchema>;

export const BonusListResponseSchema = z.object({
  eligible: z.boolean(),
  currentPlan: PlanCodeSchema,
  isReadOnly: z.boolean(),
  kosName: z.string(),
  items: z.array(BonusListItemSchema),
});
export type BonusListResponse = z.infer<typeof BonusListResponseSchema>;

export const BonusDetailResponseSchema = z.object({
  slug: BonusSlugSchema,
  title: z.string(),
  shortDescription: z.string(),
  isCustomized: z.boolean(),
  isReadOnly: z.boolean(),
  updatedAtIso: z.string().nullable(),
  kos: z.object({
    name: z.string(),
    address: z.string(),
    ownerName: z.string(),
    utilityModel: UtilityModelSchema,
  }),
  content: z.union([
    ChecklistBonusContentSchema,
    HouseRulesBonusContentSchema,
    ElectronicsGuideBonusContentSchema,
  ]),
});
export type BonusDetailResponse = z.infer<typeof BonusDetailResponseSchema>;

export interface BonusKosContext {
  kosName: string;
  kosAddress: string;
  ownerName: string;
  utilityModel: UtilityModel;
}

export function buildDefaultChecklistBonus(
  ctx: BonusKosContext
): ChecklistBonusContent {
  const baseItems: ChecklistBonusContent["checklistItems"] = [
    {
      id: "chk-1",
      name: "Kunci Pintu Kamar & Kunci Gerbang",
      defaultCondition: "Baik / Lengkap",
      notePlaceholder: "Jumlah kunci diserahkan: ... buah",
    },
    {
      id: "chk-2",
      name: "Daun Pintu, Engsel, & Slot Pengunci",
      defaultCondition: "Baik / Berfungsi",
      notePlaceholder: "",
    },
    {
      id: "chk-3",
      name: "Jendela, Kaca, & Kunci Jendela",
      defaultCondition: "Baik / Utuh",
      notePlaceholder: "",
    },
    {
      id: "chk-4",
      name: "Cat Dinding & Plafon",
      defaultCondition: "Bersih",
      notePlaceholder: "",
    },
    {
      id: "chk-5",
      name: "Lantai / Keramik",
      defaultCondition: "Utuh / Bersih",
      notePlaceholder: "",
    },
    {
      id: "chk-6",
      name: "Lampu Utama & Sakelar",
      defaultCondition: "Menyala",
      notePlaceholder: "",
    },
    {
      id: "chk-7",
      name: "Stopkontak Listrik",
      defaultCondition: "Berfungsi",
      notePlaceholder: "",
    },
    {
      id: "chk-8",
      name: "AC / Kipas Angin + Remote",
      defaultCondition: "Berfungsi",
      notePlaceholder: "Terakhir servis: ...",
    },
    {
      id: "chk-9",
      name: "Kasur / Dipan / Bantal",
      defaultCondition: "Bersih / Layak",
      notePlaceholder: "",
    },
    {
      id: "chk-10",
      name: "Lemari Pakaian / Meja / Kursi",
      defaultCondition: "Utuh",
      notePlaceholder: "",
    },
    {
      id: "chk-11",
      name: "Keran Air, Shower, & Saluran Pembuangan",
      defaultCondition: "Lancar",
      notePlaceholder: "",
    },
    {
      id: "chk-12",
      name: "Kloset & Bak / Ember Kamar Mandi",
      defaultCondition: "Bersih / Lancar",
      notePlaceholder: "",
    },
  ];

  if (ctx.utilityModel === "TOKEN_MANDIRI") {
    baseItems.push({
      id: "chk-13",
      name: "Token Listrik Awal",
      defaultCondition: "Aktif",
      notePlaceholder: "Sisa token awal: ... kWh",
    });
  }

  return {
    noticeDaysLabel: "14 hari",
    checklistItems: baseItems,
    extraElectronics: [
      { id: "elec-1", name: "Kulkas kecil", feeHint: "Rp50.000/bln" },
      { id: "elec-2", name: "Penanak nasi / dispenser", feeHint: "Rp35.000/bln" },
    ],
    depositTerms: [
      "Uang jaminan (deposit) dikembalikan penuh apabila saat keluar: kamar dan perlengkapannya dalam kondisi utuh sesuai pemakaian wajar, kunci dikembalikan lengkap, serta tidak ada tunggakan sewa.",
      "Kerusakan akibat kelalaian (misalnya tembok dipaku sembarangan hingga cat terkelupas, kaca pecah, kunci hilang, atau saluran mampet karena tisu/sampah) dipotongkan dari uang jaminan sesuai biaya perbaikan wajar.",
      "Penghuni wajib memberi kabar sebelum tanggal berhenti sewa sesuai batas waktu yang disepakati agar pengembalian deposit dapat diproses saat serah terima kunci.",
    ],
  };
}

function extractCityFromAddress(address: string): string {
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1]! : "";
}

export function buildDefaultHouseRulesBonus(
  ctx: BonusKosContext
): HouseRulesBonusContent {
  return {
    cityName: extractCityFromAddress(ctx.kosAddress),
    quietHour: "22.00 WIB",
    guestCurfew: "21.30 WIB",
    overnightFee: "Rp25.000 / malam",
    noticeDaysLabel: "14 hari",
    rules: [
      {
        id: "rule-1",
        title: "Pembayaran Sewa Tepat Waktu",
        body: "Pembayaran dilakukan paling lambat pada tanggal jatuh tempo masing-masing kamar. Jika ada kendala mendadak, harap kabari pengelola paling lambat H-2 sebelum jatuh tempo.",
      },
      {
        id: "rule-2",
        title: "Keamanan & Ketertiban Lingkungan",
        body: "Penghuni wajib menjaga ketenangan malam hari, selalu mengunci pintu gerbang setelah keluar masuk, dan dilarang keras membawa minuman keras, obat-obatan terlarang, serta barang mudah terbakar.",
      },
      {
        id: "rule-3",
        title: "Aturan Tamu & Menginap",
        body: "Tamu diterima di teras atau ruang tamu kos. Tamu menginap (khusus sesama jenis atau keluarga inti) wajib melapor maksimal pukul 20.00 WIB dengan menyerahkan foto KTP.",
      },
      {
        id: "rule-4",
        title: "Kebersihan & Perawatan Kamar",
        body: "Dilarang membuang pembalut, tisu, sisa makanan, atau plastik ke kloset maupun saluran air. Dilarang memaku dinding atau menempelkan perekat yang merusak cat tanpa izin pengelola.",
      },
      {
        id: "rule-5",
        title: "Barang Elektronik Tambahan",
        body:
          ctx.utilityModel === "MASUK_SEWA"
            ? "Penghuni yang membawa perangkat listrik berdaya terus-menerus (seperti kulkas kecil, dispenser panas-dingin, atau kompor listrik) wajib melapor untuk penyesuaian biaya listrik bulanan."
            : "Karena setiap kamar memakai token listrik mandiri, pastikan daya perangkat tidak melebihi batas MCB kamar demi keamanan bersama.",
      },
      {
        id: "rule-6",
        title: "Pindah Keluar & Pengembalian Deposit",
        body: "Kabar pindah keluar disampaikan sebelum masa sewa berakhir sesuai batas hari yang disepakati. Kamar diserahterimakan dalam keadaan bersih beserta seluruh kunci.",
      },
      {
        id: "rule-7",
        title: "Sanksi Pelanggaran",
        body: "Pelanggaran terhadap aturan keselamatan, hukum, atau ketertiban berat dapat dikenakan teguran tertulis hingga pengakhiran masa sewa.",
      },
    ],
  };
}

export function buildDefaultElectronicsGuideBonus(
  ctx: BonusKosContext
): ElectronicsGuideBonusContent {
  return {
    tariffReferenceNote:
      "Patokan tarif listrik rumah tangga non-subsidi 1.300–5.500 VA sekitar Rp1.445–Rp1.700/kWh. Bulatkan sedikit ke atas untuk menutup biaya perawatan kabel dan stopkontak.",
    electronicFees: [
      {
        id: "fee-1",
        device: "Kulkas Mini (1 Pintu)",
        usageEstimate: "±40–70W berkala (30–50 kWh/bln)",
        recommendedFee: "Rp50.000 – Rp75.000 / bulan",
      },
      {
        id: "fee-2",
        device: "Dispenser Panas-Dingin",
        usageEstimate: "±300W pemanas (35–60 kWh/bln)",
        recommendedFee: "Rp50.000 – Rp80.000 / bulan",
      },
      {
        id: "fee-3",
        device: "Penanak Nasi (Rice Cooker)",
        usageEstimate: "Masak & penghangat (15–25 kWh/bln)",
        recommendedFee: "Rp25.000 – Rp40.000 / bulan",
      },
      {
        id: "fee-4",
        device: "PC Desktop + Monitor",
        usageEstimate: "Kerja/kuliah 8–10 jam (25–45 kWh/bln)",
        recommendedFee: "Rp40.000 – Rp70.000 / bulan",
      },
      {
        id: "fee-5",
        device: "Setrika / Hair Dryer",
        usageEstimate: "Singkat rutin (8–15 kWh/bln)",
        recommendedFee: "Rp15.000 – Rp25.000 / bulan",
      },
      {
        id: "fee-6",
        device: "Sepeda / Motor Listrik (Cas Harian)",
        usageEstimate: "Pengisian penuh harian",
        recommendedFee: "Rp50.000 – Rp100.000 / bulan",
      },
    ],
    tips: [
      {
        id: "tip-1",
        title: "Beri Pemberitahuan Lebih Awal (Minimal 30–45 Hari)",
        detail:
          "Jangan menyampaikan kenaikan harga mepet tanggal bayar agar penghuni punya ruang menata anggaran.",
      },
      {
        id: "tip-2",
        title: "Sertakan Alasan yang Nyata dan Masuk Akal",
        detail:
          "Jelaskan naiknya biaya perawatan bangunan, iuran sampah/lingkungan, atau tarif air/listrik umum.",
      },
      {
        id: "tip-3",
        title: "Beri Nilai Tambah Kecil Bersamaan dengan Kenaikan",
        detail:
          "Rapikan hal yang dirasakan penghuni seperti bersihkan tandon air, servis kipas/AC bersama, atau perbaikan ringan.",
      },
      {
        id: "tip-4",
        title: "Bedakan Penghuni Lama yang Tertib Bayar",
        detail:
          "Terapkan tarif baru penuh untuk penghuni baru dulu, sedangkan penghuni lama yang tertib bisa diberi penyesuaian bertahap.",
      },
    ],
    waTemplates: [
      {
        id: "wa-1",
        title: "Penyesuaian Harga Sewa Tahunan",
        message: `Selamat pagi/sore Kak [Nama Penghuni], terima kasih selama ini sudah tinggal dengan tertib dan menjaga kebersihan di ${ctx.kosName}.\n\nMau menginformasikan jauh-jauh hari bahwa mulai tanggal [Tanggal Berlaku], tarif sewa kamar ada penyesuaian sebesar Rp[Nominal Kenaikan] per bulan (menjadi Rp[Tarif Baru]), menyesuaikan kenaikan biaya perawatan gedung dan iuran lingkungan tahun ini.\n\nBulan ini kami juga menjadwalkan pengecekan dan pembersihan rutin fasilitas kos. Kabari saya kalau ada bagian kamar yang perlu diperbaiki ya, Kak. Terima kasih banyak.`,
      },
      {
        id: "wa-2",
        title: "Pemberitahuan Biaya Cas Elektronik Tambahan",
        message: `Halo Kak [Nama Penghuni], izin konfirmasi ya. Kemarin terlihat di kamar sudah ada tambahan [kulkas kecil / dispenser].\n\nSesuai aturan ${ctx.kosName} karena listrik gabung sewa, untuk perangkat tersebut ada tambahan cas listrik wajar sebesar Rp[Nominal]/bulan mulai tagihan bulan depan. Mohon konfirmasinya ya Kak supaya catatan tagihannya rapi. Terima kasih.`,
      },
    ],
  };
}

export function buildDefaultBonusContent(
  slug: BonusSlug,
  ctx: BonusKosContext
): BonusContent {
  switch (slug) {
    case "checklist-serah-terima-kamar":
      return buildDefaultChecklistBonus(ctx);
    case "tata-tertib-perjanjian-kos":
      return buildDefaultHouseRulesBonus(ctx);
    case "panduan-cas-elektronik-penyesuaian-sewa":
      return buildDefaultElectronicsGuideBonus(ctx);
  }
}

export function getBonusSchemaBySlug(slug: BonusSlug) {
  switch (slug) {
    case "checklist-serah-terima-kamar":
      return ChecklistBonusContentSchema;
    case "tata-tertib-perjanjian-kos":
      return HouseRulesBonusContentSchema;
    case "panduan-cas-elektronik-penyesuaian-sewa":
      return ElectronicsGuideBonusContentSchema;
  }
}
