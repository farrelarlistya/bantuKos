import { z } from "zod";
import { isValidIndonesianWhatsapp, normalizeWhatsapp } from "./whatsapp.js";

export const RoleSchema = z.enum(["OWNER", "ADMIN"]);
export const PlanCodeSchema = z.enum(["monthly", "semiannual", "annual"]);
export const UtilityModelSchema = z.enum(["TOKEN_MANDIRI", "MASUK_SEWA"]);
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
