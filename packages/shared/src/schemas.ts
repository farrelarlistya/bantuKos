import { z } from "zod";
import { DEFAULT_FEATURE_FLAGS, FeatureFlagsSchema } from "./features.js";
import { isValidIndonesianWhatsapp, normalizeWhatsapp } from "./whatsapp.js";

export const RoleSchema = z.enum(["OWNER", "ADMIN"]);
export const PlanCodeSchema = z.enum(["monthly", "semiannual", "annual"]);
export const UtilityModelSchema = z.enum(["TOKEN_MANDIRI", "MASUK_SEWA"]);
export type UtilityModel = z.infer<typeof UtilityModelSchema>;
export const RoomOccupancyStatusSchema = z.enum(["OCCUPIED", "VACANT"]);
export const RoomDueStatusSchema = z.enum([
  "OVERDUE",
  "DUE_SOON",
  "SCHEDULED",
  "PAID",
  "VACANT",
]);
export const SubscriptionStateSchema = z.enum(["ACTIVE", "EXPIRING_SOON", "EXPIRED"]);

export const PinSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "PIN harus terdiri dari tepat 6 angka.");

export const WhatsappSchema = z
  .string()
  .trim()
  .refine(isValidIndonesianWhatsapp, {
    message: "Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890).",
  })
  .transform(normalizeWhatsapp);

export const DueDaySchema = z
  .number()
  .int("Tanggal jatuh tempo harus berupa angka bulat.")
  .min(1, "Tanggal jatuh tempo minimal 1.")
  .max(28, "Tanggal jatuh tempo maksimal 28 agar aman di bulan Februari.");

export const RupiahAmountSchema = z
  .number()
  .int("Nominal uang harus berupa angka bulat Rupiah.")
  .positive("Nominal harus lebih dari Rp0.");

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Masukkan alamat email yang valid (contoh: nama@email.com).");

export const MagicTokenPurposeSchema = z.enum(["ACTIVATION", "RECOVERY"]);

export const KosProfileSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  utilityModel: UtilityModelSchema,
});

export type KosProfileSummary = z.infer<typeof KosProfileSummarySchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  role: RoleSchema,
  name: z.string(),
  whatsapp: z.string(),
  email: z.string(),
  hasPin: z.boolean(),
  plan: PlanCodeSchema,
  activeUntilIso: z.string(),
  subscriptionState: SubscriptionStateSchema,
  daysRemaining: z.number().int(),
  isReadOnly: z.boolean(),
  kos: KosProfileSummarySchema.nullable(),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthSessionResponseSchema = z.object({
  authenticated: z.literal(true),
  demoMode: z.boolean(),
  serverDateIso: z.string(),
  user: AuthUserSchema,
  features: FeatureFlagsSchema.default(DEFAULT_FEATURE_FLAGS),
});

export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const LoginRequestSchema = z.object({
  whatsapp: WhatsappSchema,
  pin: PinSchema,
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const ChangePinRequestSchema = z
  .object({
    currentPin: PinSchema,
    newPin: PinSchema,
  })
  .refine((data) => data.currentPin !== data.newPin, {
    message: "PIN baru harus berbeda dari PIN saat ini.",
    path: ["newPin"],
  });

export type ChangePinRequest = z.infer<typeof ChangePinRequestSchema>;

export const RequestRecoveryRequestSchema = z.object({
  email: EmailSchema,
});

export type RequestRecoveryRequest = z.infer<typeof RequestRecoveryRequestSchema>;

export const ActivationInspectResponseSchema = z.object({
  valid: z.literal(true),
  purpose: MagicTokenPurposeSchema,
  user: z.object({
    name: z.string(),
    whatsapp: z.string(),
    email: z.string(),
    plan: PlanCodeSchema,
    hasPin: z.boolean(),
    role: RoleSchema,
  }),
  kos: KosProfileSummarySchema.nullable(),
});

export type ActivationInspectResponse = z.infer<typeof ActivationInspectResponseSchema>;

export const CompleteActivationRequestSchema = z.object({
  token: z.string().trim().min(16, "Tautan aktivasi tidak valid."),
  pin: PinSchema.optional(),
  kosName: z
    .string()
    .trim()
    .min(2, "Nama kos minimal 2 karakter.")
    .max(80, "Nama kos maksimal 80 karakter.")
    .optional(),
  kosAddress: z
    .string()
    .trim()
    .max(160, "Alamat singkat maksimal 160 karakter.")
    .optional(),
  utilityModel: UtilityModelSchema.optional(),
});

export type CompleteActivationRequest = z.infer<typeof CompleteActivationRequestSchema>;

export const SimulateLandingPaymentRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama pemilik minimal 2 karakter.")
    .max(80, "Nama pemilik maksimal 80 karakter."),
  whatsapp: WhatsappSchema,
  email: EmailSchema,
  plan: PlanCodeSchema.default("annual"),
});

export type SimulateLandingPaymentRequest = z.infer<
  typeof SimulateLandingPaymentRequestSchema
>;

export const UpdateKosProfileRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kos minimal 2 karakter.")
    .max(80, "Nama kos maksimal 80 karakter."),
  address: z
    .string()
    .trim()
    .max(160, "Alamat singkat maksimal 160 karakter.")
    .default(""),
  utilityModel: UtilityModelSchema,
  ownerName: z
    .string()
    .trim()
    .min(2, "Nama pemilik minimal 2 karakter.")
    .max(80, "Nama pemilik maksimal 80 karakter."),
});

export type UpdateKosProfileRequest = z.infer<typeof UpdateKosProfileRequestSchema>;

export const KosProfileResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  utilityModel: UtilityModelSchema,
  ownerName: z.string(),
});

export type KosProfileResponse = z.infer<typeof KosProfileResponseSchema>;

export const RoomMutationInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Kode kamar wajib diisi (contoh: A-01).")
      .max(20, "Kode kamar maksimal 20 karakter."),
    floorLabel: z
      .string()
      .trim()
      .min(1, "Label lantai wajib diisi (contoh: Lantai 1).")
      .max(40, "Label lantai maksimal 40 karakter."),
    monthlyRent: RupiahAmountSchema,
    dueDay: DueDaySchema,
    occupancyStatus: RoomOccupancyStatusSchema,
    activeTenantName: z.string().trim().max(80).nullable().optional(),
    activeTenantWhatsapp: z.string().trim().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.occupancyStatus === "OCCUPIED") {
      if (!data.activeTenantName || data.activeTenantName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["activeTenantName"],
          message: "Nama penghuni wajib diisi minimal 2 karakter saat kamar terisi.",
        });
      }
      if (
        !data.activeTenantWhatsapp ||
        !isValidIndonesianWhatsapp(data.activeTenantWhatsapp)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["activeTenantWhatsapp"],
          message: "Masukkan nomor WhatsApp penghuni yang valid (contoh: 081234567890).",
        });
      }
    }
  })
  .transform((data) => ({
    code: data.code.trim().toUpperCase(),
    floorLabel: data.floorLabel.trim(),
    monthlyRent: data.monthlyRent,
    dueDay: data.dueDay,
    occupancyStatus: data.occupancyStatus,
    activeTenantName:
      data.occupancyStatus === "OCCUPIED" ? (data.activeTenantName?.trim() ?? null) : null,
    activeTenantWhatsapp:
      data.occupancyStatus === "OCCUPIED" && data.activeTenantWhatsapp
        ? normalizeWhatsapp(data.activeTenantWhatsapp)
        : null,
  }));

export type RoomMutationInput = z.input<typeof RoomMutationInputSchema>;
export type RoomMutationParsed = z.output<typeof RoomMutationInputSchema>;

export const MoveOutTenantRequestSchema = z.object({
  note: z
    .string()
    .trim()
    .max(160, "Catatan pindah maksimal 160 karakter.")
    .optional(),
});

export type MoveOutTenantRequest = z.infer<typeof MoveOutTenantRequestSchema>;

export const TenantHistoryItemSchema = z.object({
  id: z.string(),
  roomId: z.string(),
  tenantName: z.string(),
  tenantWhatsapp: z.string(),
  monthlyRent: z.number().int(),
  moveInDateIso: z.string(),
  moveOutDateIso: z.string().nullable(),
  note: z.string().nullable(),
});

export type TenantHistoryItem = z.infer<typeof TenantHistoryItemSchema>;

export const RoomReceiptSummarySchema = z.object({
  id: z.string(),
  receiptCode: z.string(),
  billingPeriod: z.string(),
  tenantNameSnapshot: z.string(),
  amount: z.number().int(),
  status: z.enum(["PAID", "VOIDED"]),
  paidAtIso: z.string(),
  voidedAtIso: z.string().nullable(),
  voidReason: z.string().nullable(),
});

export type RoomReceiptSummary = z.infer<typeof RoomReceiptSummarySchema>;

export const DashboardRoomItemSchema = z.object({
  id: z.string(),
  code: z.string(),
  floorLabel: z.string(),
  monthlyRent: z.number().int(),
  dueDay: z.number().int().min(1).max(28),
  occupancyStatus: RoomOccupancyStatusSchema,
  activeTenantName: z.string().nullable(),
  activeTenantWhatsapp: z.string().nullable(),
  dueStatus: RoomDueStatusSchema,
  dueLabel: z.string(),
  dueDetailText: z.string(),
  dueDaysDiff: z.number().int().nullable(),
  duePriorityRank: z.number().int(),
  receiptCodeForPeriod: z.string().nullable(),
});

export type DashboardRoomItem = z.infer<typeof DashboardRoomItemSchema>;

export const DashboardBerandaResponseSchema = z.object({
  demoMode: z.boolean(),
  serverDateIso: z.string(),
  billingPeriod: z.string(),
  monthLabel: z.string(),
  shortMonthLabel: z.string(),
  owner: z.object({
    name: z.string(),
    whatsapp: z.string(),
  }),
  kos: z.object({
    id: z.string(),
    name: z.string(),
    address: z.string(),
    utilityModel: UtilityModelSchema,
  }),
  subscription: z.object({
    plan: PlanCodeSchema,
    activeUntilIso: z.string(),
    state: SubscriptionStateSchema,
    daysRemaining: z.number().int(),
    isReadOnly: z.boolean(),
  }),
  summary: z.object({
    totalRooms: z.number().int(),
    occupiedRooms: z.number().int(),
    vacantRooms: z.number().int(),
    overdueCount: z.number().int(),
    dueSoonCount: z.number().int(),
    needActionCount: z.number().int(),
    paidCount: z.number().int(),
    scheduledCount: z.number().int(),
    rentIncome: z.number().int(),
    totalExpense: z.number().int(),
    netCashThisMonth: z.number().int(),
  }),
  priorityRooms: z.array(DashboardRoomItemSchema),
  otherRooms: z.array(DashboardRoomItemSchema),
});

export type DashboardBerandaResponse = z.infer<typeof DashboardBerandaResponseSchema>;

export const RoomListResponseSchema = z.object({
  demoMode: z.boolean(),
  serverDateIso: z.string(),
  billingPeriod: z.string(),
  monthLabel: z.string(),
  kosName: z.string(),
  utilityModel: UtilityModelSchema.default("TOKEN_MANDIRI"),
  isReadOnly: z.boolean(),
  rooms: z.array(DashboardRoomItemSchema),
});

export type RoomListResponse = z.infer<typeof RoomListResponseSchema>;

export const RoomDetailResponseSchema = z.object({
  demoMode: z.boolean(),
  serverDateIso: z.string(),
  billingPeriod: z.string(),
  monthLabel: z.string(),
  isReadOnly: z.boolean(),
  kos: KosProfileSummarySchema,
  room: DashboardRoomItemSchema.extend({
    moveInDateIso: z.string().nullable(),
  }),
  tenantHistories: z.array(TenantHistoryItemSchema),
  receipts: z.array(RoomReceiptSummarySchema),
});

export type RoomDetailResponse = z.infer<typeof RoomDetailResponseSchema>;

// ==========================================
// Kontrak M3: Pembayaran Sewa, Kuitansi, & Buku Kas
// ==========================================

export const BillingPeriodSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format bulan tidak valid (contoh: 2026-12).");

export const ExpenseCategorySchema = z.enum([
  "SERVIS_PERBAIKAN",
  "LISTRIK_UMUM",
  "KEBERSIHAN_SAMPAH",
  "LAINNYA",
]);

export const CashCategorySchema = z.enum([
  "SEWA_KAMAR",
  "SERVIS_PERBAIKAN",
  "LISTRIK_UMUM",
  "KEBERSIHAN_SAMPAH",
  "LAINNYA",
  "KOREKSI_BATAL",
]);

export const PaymentStatusSchema = z.enum(["PAID", "VOIDED"]);

export const RecordRentPaymentRequestSchema = z.object({
  billingPeriod: BillingPeriodSchema.optional(),
});

export type RecordRentPaymentRequest = z.infer<typeof RecordRentPaymentRequestSchema>;

export const ReceiptDetailSchema = z.object({
  id: z.string(),
  receiptCode: z.string(),
  billingPeriod: BillingPeriodSchema,
  monthLabel: z.string(),
  status: PaymentStatusSchema,
  amount: z.number().int(),
  paidAtIso: z.string(),
  voidedAtIso: z.string().nullable(),
  voidReason: z.string().nullable(),
  roomCode: z.string(),
  tenantName: z.string(),
  tenantWhatsapp: z.string().nullable(),
  kosName: z.string(),
  kosAddress: z.string(),
  ownerName: z.string(),
  utilityModel: UtilityModelSchema.default("TOKEN_MANDIRI"),
});

export type ReceiptDetail = z.infer<typeof ReceiptDetailSchema>;

export const PublicReceiptDetailSchema = z.object({
  receiptCode: z.string(),
  billingPeriod: BillingPeriodSchema,
  monthLabel: z.string(),
  status: PaymentStatusSchema,
  amount: z.number().int(),
  paidAtIso: z.string(),
  voidedAtIso: z.string().nullable(),
  voidReason: z.string().nullable(),
  roomCode: z.string(),
  tenantName: z.string(),
  kosName: z.string(),
  kosAddress: z.string(),
  utilityModel: UtilityModelSchema.default("TOKEN_MANDIRI"),
});

export type PublicReceiptDetail = z.infer<typeof PublicReceiptDetailSchema>;

export const RecordRentPaymentResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  receipt: ReceiptDetailSchema,
});

export type RecordRentPaymentResponse = z.infer<typeof RecordRentPaymentResponseSchema>;

export const CreateExpenseRequestSchema = z.object({
  category: ExpenseCategorySchema,
  amount: RupiahAmountSchema,
  description: z
    .string()
    .trim()
    .min(2, "Catatan pengeluaran minimal 2 karakter.")
    .max(160, "Catatan pengeluaran maksimal 160 karakter."),
  entryDate: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Format tanggal tidak valid.")
    .optional(),
});

export type CreateExpenseRequest = z.infer<typeof CreateExpenseRequestSchema>;

export const CashLedgerEntryItemSchema = z.object({
  id: z.string(),
  type: z.enum(["INCOME", "EXPENSE"]),
  category: CashCategorySchema,
  direction: z.enum(["IN", "OUT"]),
  amount: z.number().int(),
  description: z.string(),
  entryDateIso: z.string(),
  createdAtIso: z.string(),
  relatedPaymentId: z.string().nullable(),
  relatedReceiptCode: z.string().nullable(),
  reversesEntryId: z.string().nullable(),
  isReversed: z.boolean(),
});

export type CashLedgerEntryItem = z.infer<typeof CashLedgerEntryItemSchema>;

export const CashLedgerMonthlyResponseSchema = z.object({
  demoMode: z.boolean(),
  serverDateIso: z.string(),
  currentBillingPeriod: BillingPeriodSchema,
  billingPeriod: BillingPeriodSchema,
  monthLabel: z.string(),
  shortMonthLabel: z.string(),
  kosName: z.string(),
  utilityModel: UtilityModelSchema.default("TOKEN_MANDIRI"),
  isReadOnly: z.boolean(),
  summary: z.object({
    rentIncome: z.number().int(),
    totalExpense: z.number().int(),
    netProfit: z.number().int(),
    totalIn: z.number().int(),
    totalOut: z.number().int(),
  }),
  entries: z.array(CashLedgerEntryItemSchema),
});

export type CashLedgerMonthlyResponse = z.infer<typeof CashLedgerMonthlyResponseSchema>;

export const CreateExpenseResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  entry: CashLedgerEntryItemSchema,
});

export type CreateExpenseResponse = z.infer<typeof CreateExpenseResponseSchema>;

// ==========================================
// Kontrak M4: Koreksi Kas, Perpanjangan Paket, Admin, & /dev
// ==========================================

export const VoidReasonSchema = z
  .string()
  .trim()
  .min(3, "Tuliskan alasan pembatalan minimal 3 karakter.")
  .max(160, "Alasan pembatalan maksimal 160 karakter.");

export const VoidCashEntryRequestSchema = z.object({
  reason: VoidReasonSchema,
});

export type VoidCashEntryRequest = z.infer<typeof VoidCashEntryRequestSchema>;

export const VoidCashEntryResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  reversalEntry: CashLedgerEntryItemSchema,
  voidedReceiptCode: z.string().nullable(),
});

export type VoidCashEntryResponse = z.infer<typeof VoidCashEntryResponseSchema>;

export const VoidReceiptRequestSchema = z.object({
  reason: VoidReasonSchema,
});

export type VoidReceiptRequest = z.infer<typeof VoidReceiptRequestSchema>;

export const VoidReceiptResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  receipt: ReceiptDetailSchema,
  reversalEntry: CashLedgerEntryItemSchema,
});

export type VoidReceiptResponse = z.infer<typeof VoidReceiptResponseSchema>;

export const SubscriptionOrderItemSchema = z.object({
  id: z.string(),
  plan: PlanCodeSchema,
  amount: z.number().int(),
  status: z.enum(["PENDING", "PAID"]),
  provider: z.string(),
  externalRef: z.string().nullable(),
  note: z.string().nullable(),
  paidAtIso: z.string().nullable(),
  createdAtIso: z.string(),
});

export type SubscriptionOrderItem = z.infer<typeof SubscriptionOrderItemSchema>;

export const SubscriptionStatusResponseSchema = z.object({
  plan: PlanCodeSchema,
  activeUntilIso: z.string(),
  state: SubscriptionStateSchema,
  daysRemaining: z.number().int(),
  isReadOnly: z.boolean(),
  providerMode: z.enum(["SIMULATION", "MAYAR"]),
  orders: z.array(SubscriptionOrderItemSchema),
});

export type SubscriptionStatusResponse = z.infer<typeof SubscriptionStatusResponseSchema>;

export const RenewSubscriptionRequestSchema = z.object({
  plan: PlanCodeSchema,
});

export type RenewSubscriptionRequest = z.infer<typeof RenewSubscriptionRequestSchema>;

export const RenewSubscriptionResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  subscription: z.object({
    plan: PlanCodeSchema,
    activeUntilIso: z.string(),
    state: SubscriptionStateSchema,
    daysRemaining: z.number().int(),
    isReadOnly: z.boolean(),
  }),
  order: SubscriptionOrderItemSchema,
});

export type RenewSubscriptionResponse = z.infer<typeof RenewSubscriptionResponseSchema>;

export const AdminOwnerItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  whatsapp: z.string(),
  email: z.string(),
  hasPin: z.boolean(),
  plan: PlanCodeSchema,
  activeUntilIso: z.string(),
  subscriptionState: SubscriptionStateSchema,
  daysRemaining: z.number().int(),
  isReadOnly: z.boolean(),
  kosName: z.string().nullable(),
  kosAddress: z.string().nullable(),
  roomsCount: z.number().int(),
  createdAtIso: z.string(),
});

export type AdminOwnerItem = z.infer<typeof AdminOwnerItemSchema>;

export const AdminOwnersResponseSchema = z.object({
  ok: z.literal(true),
  serverDateIso: z.string(),
  demoMode: z.boolean(),
  admin: z.object({
    name: z.string(),
    whatsapp: z.string(),
  }),
  summary: z.object({
    totalOwners: z.number().int(),
    activeOwners: z.number().int(),
    expiringSoonOwners: z.number().int(),
    expiredOwners: z.number().int(),
  }),
  owners: z.array(AdminOwnerItemSchema),
});

export type AdminOwnersResponse = z.infer<typeof AdminOwnersResponseSchema>;

export const AdminResetPinRequestSchema = z.object({
  newPin: PinSchema,
});

export type AdminResetPinRequest = z.infer<typeof AdminResetPinRequestSchema>;

export const AdminResetPinResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
});

export type AdminResetPinResponse = z.infer<typeof AdminResetPinResponseSchema>;

export const AdminExtendSubscriptionRequestSchema = z.object({
  plan: PlanCodeSchema,
  note: z
    .string()
    .trim()
    .max(120, "Catatan admin maksimal 120 karakter.")
    .optional(),
});

export type AdminExtendSubscriptionRequest = z.infer<
  typeof AdminExtendSubscriptionRequestSchema
>;

export const AdminExtendSubscriptionResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  owner: AdminOwnerItemSchema,
});

export type AdminExtendSubscriptionResponse = z.infer<
  typeof AdminExtendSubscriptionResponseSchema
>;

export const SimulatedEmailRecordSchema = z.object({
  id: z.string(),
  purpose: MagicTokenPurposeSchema,
  to: z.string(),
  recipientName: z.string(),
  subject: z.string(),
  actionUrl: z.string(),
  sentAtIso: z.string(),
});

export type SimulatedEmailRecordDto = z.infer<typeof SimulatedEmailRecordSchema>;

export const DevStateResponseSchema = z.object({
  demoMode: z.literal(true),
  serverDateIso: z.string(),
  offsetDays: z.number().int(),
  billingPeriod: BillingPeriodSchema,
  monthLabel: z.string(),
  stats: z.object({
    ownersCount: z.number().int(),
    roomsCount: z.number().int(),
    paymentsCount: z.number().int(),
    ledgerCount: z.number().int(),
  }),
  targetOwner: z
    .object({
      id: z.string(),
      name: z.string(),
      whatsapp: z.string(),
      email: z.string(),
      plan: PlanCodeSchema,
      activeUntilIso: z.string(),
      subscriptionState: SubscriptionStateSchema,
      daysRemaining: z.number().int(),
      isReadOnly: z.boolean(),
    })
    .nullable(),
  recentEmails: z.array(SimulatedEmailRecordSchema),
});

export type DevStateResponse = z.infer<typeof DevStateResponseSchema>;

export const DevShiftClockRequestSchema = z.object({
  deltaDays: z
    .number()
    .int("Jumlah hari geser harus berupa angka bulat.")
    .min(-365, "Geser tanggal maksimal -365 hari.")
    .max(730, "Geser tanggal maksimal +730 hari."),
});

export type DevShiftClockRequest = z.infer<typeof DevShiftClockRequestSchema>;

export const DevResetDemoResponseSchema = z.object({
  ok: z.literal(true),
  message: z.string(),
  roomsCount: z.number().int(),
  paymentsCount: z.number().int(),
  ledgerCount: z.number().int(),
  demoDateIso: z.string(),
  elapsedMs: z.number().int(),
});

export type DevResetDemoResponse = z.infer<typeof DevResetDemoResponseSchema>;

// ==========================================
// Kontrak Integrasi LandingPage ↔ API
// ==========================================

export const LandingVariantSchema = z.enum(["a", "b"]);
export type LandingVariant = z.infer<typeof LandingVariantSchema>;

export const LandingCtaPositionSchema = z.enum([
  "cta_1_hero",
  "cta_2_benefit",
  "cta_3_scarcity",
  "cta_4_faq",
]);
export type LandingCtaPosition = z.infer<typeof LandingCtaPositionSchema>;

export const PromoStatusResponseSchema = z.object({
  quotaLimit: z.number().int(),
  paidAnnualPromoCount: z.number().int(),
  remainingQuota: z.number().int(),
  promoEndTimestamp: z.string(),
  promoActive: z.boolean(),
});
export type PromoStatusResponse = z.infer<typeof PromoStatusResponseSchema>;

export const LandingCheckoutRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap wajib diisi minimal 2 huruf.")
    .max(80, "Nama lengkap maksimal 80 karakter."),
  whatsapp: WhatsappSchema,
  email: EmailSchema,
  plan: PlanCodeSchema.default("annual"),
  variant: LandingVariantSchema.default("a"),
  ctaPosition: LandingCtaPositionSchema.default("cta_1_hero"),
  landingOrigin: z.string().url().optional(),
});
export type LandingCheckoutRequest = z.infer<typeof LandingCheckoutRequestSchema>;

export const LandingCheckoutResponseSchema = z.object({
  orderCode: z.string(),
  mode: z.enum(["simulation", "mayar"]),
  checkoutUrl: z.string(),
  amount: z.number().int(),
  isPromoAnnual: z.boolean(),
});
export type LandingCheckoutResponse = z.infer<typeof LandingCheckoutResponseSchema>;

export const LandingOrderDetailResponseSchema = z.object({
  orderCode: z.string(),
  status: z.enum(["PENDING", "PAID"]),
  plan: PlanCodeSchema,
  planLabel: z.string(),
  amount: z.number().int(),
  isPromoAnnual: z.boolean(),
  hasBonus: z.boolean(),
  buyerName: z.string(),
  buyerWhatsapp: z.string(),
  buyerEmail: z.string(),
  variant: LandingVariantSchema,
  hasPin: z.boolean(),
  isExistingAccount: z.boolean(),
  activationUrl: z.string().nullable(),
  loginUrl: z.string(),
});
export type LandingOrderDetailResponse = z.infer<typeof LandingOrderDetailResponseSchema>;
