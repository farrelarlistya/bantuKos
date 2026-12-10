import { describe, expect, it } from "vitest";
import {
  AdminExtendSubscriptionRequestSchema,
  AdminResetPinRequestSchema,
  ANNUAL_PROMO_PRICE_RUPIAH,
  BillingPeriodSchema,
  buildDefaultChecklistBonus,
  buildDefaultElectronicsGuideBonus,
  buildDefaultHouseRulesBonus,
  buildReceiptShareMessage,
  buildReceiptShareWaUrl,
  buildRentReminderMessage,
  buildRentReminderWaUrl,
  calculateCashSummary,
  calculateExtendedActiveUntil,
  calculateRoomDueStatus,
  ChangePinRequestSchema,
  ChecklistBonusContentSchema,
  CompleteActivationRequestSchema,
  CreateExpenseRequestSchema,
  DEFAULT_FEATURE_FLAGS,
  DevShiftClockRequestSchema,
  ElectronicsGuideBonusContentSchema,
  evaluateSubscriptionStatus,
  formatIsoDateInput,
  formatMonthYearId,
  formatRupiah,
  getBillingPeriod,
  getCashCategoryLabel,
  getExpenseCategoryOptions,
  getUtilityReceiptNote,
  getUtilityRoomRentHint,
  hasBonusAccess,
  HouseRulesBonusContentSchema,
  isValidIndonesianWhatsapp,
  LandingCheckoutRequestSchema,
  LoginRequestSchema,
  normalizeWhatsapp,
  PinSchema,
  RecordRentPaymentRequestSchema,
  RenewSubscriptionRequestSchema,
  resolveBooleanFeatureFlag,
  resolveCheckoutPlanPrice,
  resolveEffectivePlan,
  resolveFeatureFlags,
  RoomMutationInputSchema,
  shiftBillingPeriod,
  SimulateLandingPaymentRequestSchema,
  sortRoomsByPriority,
  UpdateKosProfileRequestSchema,
  VoidCashEntryRequestSchema,
  WhatsappSchema,
} from "../src/index.js";

describe("whatsapp utilities", () => {
  it("normalizes Indonesian numbers to 62 prefix", () => {
    expect(normalizeWhatsapp("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsapp("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsapp("81234567890")).toBe("6281234567890");
  });

  it("validates Indonesian WhatsApp numbers and rejects invalid ones", () => {
    expect(isValidIndonesianWhatsapp("081234567890")).toBe(true);
    expect(isValidIndonesianWhatsapp("0812")).toBe(false);
    expect(WhatsappSchema.parse("0812-3456-7890")).toBe("6281234567890");
  });

  it("builds polite WA reminder message and wa.me URL", () => {
    const msg = buildRentReminderMessage({
      tenantName: "Andi Pratama",
      roomCode: "A-02",
      kosName: "Kos Melati Jaya",
      billingPeriod: "2026-12",
      monthlyRent: 1150000,
      dueDay: 8,
    });
    expect(msg).toContain("Andi Pratama");
    expect(msg).toContain("Kamar A-02");
    expect(msg).toContain("Desember 2026");
    expect(msg).toContain("Rp1.150.000");

    const url = buildRentReminderWaUrl("081299990002", {
      tenantName: "Andi Pratama",
      roomCode: "A-02",
      kosName: "Kos Melati Jaya",
      billingPeriod: "2026-12",
      monthlyRent: 1150000,
      dueDay: 8,
    });
    expect(url.startsWith("https://wa.me/6281299990002?text=")).toBe(true);
  });
});

describe("money and date formatting", () => {
  it("formats integer Rupiah without decimals", () => {
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(1150000)).toBe("Rp1.150.000");
    expect(formatRupiah(-150000)).toBe("-Rp150.000");
  });

  it("formats billing period in Indonesian", () => {
    const date = new Date(2026, 11, 10); // 10 Dec 2026
    expect(getBillingPeriod(date)).toBe("2026-12");
    expect(formatMonthYearId("2026-12")).toBe("Desember 2026");
  });
});

describe("due-date status calculator (ClockService deterministic)", () => {
  const refDate = new Date(2026, 11, 10, 9, 0, 0); // 10 Dec 2026

  it("handles H+5 overdue, H0 due today, H-1..H-3 due soon, H-4 scheduled", () => {
    expect(
      calculateRoomDueStatus({
        occupancyStatus: "OCCUPIED",
        dueDay: 5,
        isPaidForPeriod: false,
        now: refDate,
      })
    ).toMatchObject({ status: "OVERDUE", daysDiff: -5, priorityRank: 0 });

    expect(
      calculateRoomDueStatus({
        occupancyStatus: "OCCUPIED",
        dueDay: 10,
        isPaidForPeriod: false,
        now: refDate,
      })
    ).toMatchObject({ status: "OVERDUE", daysDiff: 0, detailText: "Tgl 10 · Hari ini" });

    expect(
      calculateRoomDueStatus({
        occupancyStatus: "OCCUPIED",
        dueDay: 11,
        isPaidForPeriod: false,
        now: refDate,
      })
    ).toMatchObject({ status: "DUE_SOON", label: "Segera (H-1)", priorityRank: 1 });

    expect(
      calculateRoomDueStatus({
        occupancyStatus: "OCCUPIED",
        dueDay: 13,
        isPaidForPeriod: false,
        now: refDate,
      })
    ).toMatchObject({ status: "DUE_SOON", label: "Segera (H-3)", priorityRank: 1 });

    expect(
      calculateRoomDueStatus({
        occupancyStatus: "OCCUPIED",
        dueDay: 14,
        isPaidForPeriod: false,
        now: refDate,
      })
    ).toMatchObject({ status: "SCHEDULED", priorityRank: 2 });
  });

  it("handles PAID and VACANT rooms regardless of dueDay", () => {
    expect(
      calculateRoomDueStatus({
        occupancyStatus: "OCCUPIED",
        dueDay: 5,
        isPaidForPeriod: true,
        now: refDate,
      })
    ).toMatchObject({ status: "PAID", priorityRank: 3 });

    expect(
      calculateRoomDueStatus({
        occupancyStatus: "VACANT",
        dueDay: 5,
        isPaidForPeriod: false,
        now: refDate,
      })
    ).toMatchObject({ status: "VACANT", priorityRank: 4 });
  });

  it("sorts priority rooms overdue first then due soon then dueDay", () => {
    const sorted = sortRoomsByPriority([
      { code: "A-03", dueDay: 11, duePriorityRank: 1 },
      { code: "B-01", dueDay: 10, duePriorityRank: 0 },
      { code: "A-01", dueDay: 5, duePriorityRank: 0 },
    ]);
    expect(sorted.map((r) => r.code)).toEqual(["A-01", "B-01", "A-03"]);
  });
});

describe("append-only cashflow ledger calculation", () => {
  it("computes rent income, expense, net profit, and reversals accurately", () => {
    const summary = calculateCashSummary([
      { type: "INCOME", direction: "IN", amount: 1150000 },
      { type: "EXPENSE", direction: "OUT", amount: 150000 },
    ]);
    expect(summary).toEqual({
      rentIncome: 1150000,
      totalExpense: 150000,
      netProfit: 1000000,
      totalIn: 1150000,
      totalOut: 150000,
    });

    const afterVoid = calculateCashSummary([
      { type: "INCOME", direction: "IN", amount: 1150000 },
      { type: "INCOME", direction: "OUT", amount: 1150000, reversesEntryId: "entry-1" },
    ]);
    expect(afterVoid.netProfit).toBe(0);
    expect(afterVoid.rentIncome).toBe(0);
  });
});

describe("subscription & pin schemas", () => {
  it("evaluates active, expiring soon (H-7), and expired states", () => {
    const now = new Date(2026, 11, 10);
    expect(evaluateSubscriptionStatus(new Date(2027, 5, 10), now).state).toBe("ACTIVE");
    expect(evaluateSubscriptionStatus(new Date(2026, 11, 15), now)).toMatchObject({
      state: "EXPIRING_SOON",
      isReadOnly: false,
    });
    expect(evaluateSubscriptionStatus(new Date(2026, 11, 9), now)).toMatchObject({
      state: "EXPIRED",
      isReadOnly: true,
    });
  });

  it("enforces exact 6-digit PIN", () => {
    expect(PinSchema.safeParse("123456").success).toBe(true);
    expect(PinSchema.safeParse("12345").success).toBe(false);
    expect(PinSchema.safeParse("12345a").success).toBe(false);
  });
});

describe("M2 auth, kos profile, and room schemas", () => {
  it("normalizes WA and validates login and change-pin rules", () => {
    const login = LoginRequestSchema.parse({ whatsapp: "0812-3456-7890", pin: "123456" });
    expect(login.whatsapp).toBe("6281234567890");
    expect(login.pin).toBe("123456");

    expect(
      ChangePinRequestSchema.safeParse({ currentPin: "123456", newPin: "123456" }).success
    ).toBe(false);
    expect(
      ChangePinRequestSchema.safeParse({ currentPin: "123456", newPin: "654321" }).success
    ).toBe(true);
  });

  it("validates LandingPage simulated payment and activation payloads", () => {
    const sim = SimulateLandingPaymentRequestSchema.parse({
      name: "Pak Ahmad",
      whatsapp: "+62 813-2222-3333",
      email: "  AHMAD@KosBaru.id ",
      plan: "semiannual",
    });
    expect(sim.whatsapp).toBe("6281322223333");
    expect(sim.email).toBe("ahmad@kosbaru.id");

    expect(
      CompleteActivationRequestSchema.safeParse({
        token: "tok_1234567890abcdef",
        pin: "456789",
        kosName: "Kos Anggrek",
        kosAddress: "Jl. Kaliurang Km 6",
        utilityModel: "TOKEN_MANDIRI",
      }).success
    ).toBe(true);
  });

  it("validates kos profile update and room occupied/vacant rules", () => {
    expect(
      UpdateKosProfileRequestSchema.safeParse({
        name: "Kos Melati Asri",
        address: "Jl. Melati No. 14",
        utilityModel: "MASUK_SEWA",
        ownerName: "Ibu Ratna",
      }).success
    ).toBe(true);

    // Occupied room requires tenant name & valid WA, and uppercases code
    const occupied = RoomMutationInputSchema.parse({
      code: "c-01",
      floorLabel: "Lantai 1",
      monthlyRent: 1300000,
      dueDay: 28,
      occupancyStatus: "OCCUPIED",
      activeTenantName: "Rina Putri",
      activeTenantWhatsapp: "081355556666",
    });
    expect(occupied.code).toBe("C-01");
    expect(occupied.activeTenantWhatsapp).toBe("6281355556666");

    // Occupied room missing tenant fails
    expect(
      RoomMutationInputSchema.safeParse({
        code: "C-02",
        floorLabel: "Lantai 1",
        monthlyRent: 1300000,
        dueDay: 10,
        occupancyStatus: "OCCUPIED",
      }).success
    ).toBe(false);

    // Due day > 28 rejected (February safety invariant)
    expect(
      RoomMutationInputSchema.safeParse({
        code: "C-03",
        floorLabel: "Lantai 1",
        monthlyRent: 1000000,
        dueDay: 29,
        occupancyStatus: "VACANT",
      }).success
    ).toBe(false);

    // Vacant room clears tenant fields
    const vacant = RoomMutationInputSchema.parse({
      code: "C-04",
      floorLabel: "Lantai 2",
      monthlyRent: 1100000,
      dueDay: 1,
      occupancyStatus: "VACANT",
      activeTenantName: "Ignored",
      activeTenantWhatsapp: "081200000000",
    });
    expect(vacant.activeTenantName).toBeNull();
    expect(vacant.activeTenantWhatsapp).toBeNull();
  });
});

describe("M3 receipt WA share, billing period shift, and expense schemas", () => {
  it("builds polite receipt share message and wa.me URL", () => {
    const msg = buildReceiptShareMessage({
      tenantName: "Andi Pratama",
      roomCode: "A-02",
      kosName: "Kos Melati Jaya",
      billingPeriod: "2026-12",
      amount: 1150000,
      receiptCode: "BK-2026-001",
      receiptUrl: "http://localhost:5173/kuitansi/BK-2026-001",
    });
    expect(msg).toContain("Andi Pratama");
    expect(msg).toContain("BK-2026-001");
    expect(msg).toContain("Rp1.150.000");
    expect(msg).toContain("http://localhost:5173/kuitansi/BK-2026-001");

    const url = buildReceiptShareWaUrl("081299990002", {
      tenantName: "Andi Pratama",
      roomCode: "A-02",
      kosName: "Kos Melati Jaya",
      billingPeriod: "2026-12",
      amount: 1150000,
      receiptCode: "BK-2026-001",
      receiptUrl: "http://localhost:5173/kuitansi/BK-2026-001",
    });
    expect(url.startsWith("https://wa.me/6281299990002?text=")).toBe(true);
  });

  it("shifts billing periods cleanly across year boundaries", () => {
    expect(shiftBillingPeriod("2026-12", 1)).toBe("2027-01");
    expect(shiftBillingPeriod("2026-01", -1)).toBe("2025-12");
    expect(BillingPeriodSchema.safeParse("2026-12").success).toBe(true);
    expect(BillingPeriodSchema.safeParse("2026-13").success).toBe(false);
    expect(formatIsoDateInput(new Date(2026, 11, 10))).toBe("2026-12-10");
  });

  it("validates rent payment and cash expense payloads", () => {
    expect(RecordRentPaymentRequestSchema.safeParse({}).success).toBe(true);
    expect(RecordRentPaymentRequestSchema.safeParse({ billingPeriod: "2026-12" }).success).toBe(
      true
    );
    expect(RecordRentPaymentRequestSchema.safeParse({ billingPeriod: "12-2026" }).success).toBe(
      false
    );

    const validExpense = CreateExpenseRequestSchema.parse({
      category: "SERVIS_PERBAIKAN",
      amount: 150000,
      description: "  Servis keran kamar mandi  ",
      entryDate: "2026-12-10",
    });
    expect(validExpense.description).toBe("Servis keran kamar mandi");

    expect(
      CreateExpenseRequestSchema.safeParse({
        category: "SERVIS_PERBAIKAN",
        amount: 0,
        description: "Nol",
      }).success
    ).toBe(false);

    expect(
      CreateExpenseRequestSchema.safeParse({
        category: "SERVIS_PERBAIKAN",
        amount: 150000.5,
        description: "Ada desimal",
      }).success
    ).toBe(false);
  });
});

describe("M4 void reversal, subscription renewal, admin, and dev schemas", () => {
  it("reverses both rent income and expense accurately in append-only cash summary", () => {
    const summary = calculateCashSummary([
      { type: "INCOME", direction: "IN", amount: 1150000 },
      { type: "EXPENSE", direction: "OUT", amount: 150000 },
      { type: "EXPENSE", direction: "IN", amount: 150000, reversesEntryId: "exp-1" },
    ]);
    expect(summary).toEqual({
      rentIncome: 1150000,
      totalExpense: 0,
      netProfit: 1150000,
      totalIn: 1300000,
      totalOut: 150000,
    });
  });

  it("extends subscription from activeUntil if still active, or from now if expired", () => {
    const now = new Date(2026, 11, 10, 12, 0, 0);
    const expiredUntil = new Date(2026, 11, 5, 12, 0, 0);
    const activeUntil = new Date(2026, 11, 20, 12, 0, 0);

    const renewedExpired = calculateExtendedActiveUntil(expiredUntil, now, "monthly");
    expect(renewedExpired.getFullYear()).toBe(2027);
    expect(renewedExpired.getMonth()).toBe(0);
    expect(renewedExpired.getDate()).toBe(9); // 10 Dec + 30 days = 9 Jan

    const renewedActive = calculateExtendedActiveUntil(activeUntil, now, "semiannual");
    const diffDays = Math.round(
      (renewedActive.getTime() - activeUntil.getTime()) / (24 * 60 * 60 * 1000)
    );
    expect(diffDays).toBe(180);

    // Aturan Opsi A: saat akun aktif, menambah durasi lebih pendek tidak menurunkan plan
    expect(resolveEffectivePlan("annual", activeUntil, now, "monthly")).toBe("annual");
    expect(resolveEffectivePlan("monthly", activeUntil, now, "annual")).toBe("annual");
    expect(resolveEffectivePlan("annual", expiredUntil, now, "monthly")).toBe("monthly");
  });

  it("validates void reason, renewal plan, admin reset pin, and dev shift payloads", () => {
    expect(VoidCashEntryRequestSchema.safeParse({ reason: "ab" }).success).toBe(false);
    expect(
      VoidCashEntryRequestSchema.parse({ reason: "  Salah pilih kamar  " }).reason
    ).toBe("Salah pilih kamar");

    expect(RenewSubscriptionRequestSchema.safeParse({ plan: "semiannual" }).success).toBe(true);
    expect(RenewSubscriptionRequestSchema.safeParse({ plan: "weekly" }).success).toBe(false);

    expect(AdminResetPinRequestSchema.safeParse({ newPin: "654321" }).success).toBe(true);
    expect(AdminResetPinRequestSchema.safeParse({ newPin: "1234" }).success).toBe(false);

    expect(
      AdminExtendSubscriptionRequestSchema.parse({
        plan: "monthly",
        note: "  Transfer manual BCA  ",
      }).note
    ).toBe("Transfer manual BCA");

    expect(DevShiftClockRequestSchema.safeParse({ deltaDays: 3 }).success).toBe(true);
    expect(DevShiftClockRequestSchema.safeParse({ deltaDays: 1.5 }).success).toBe(false);
  });
});

describe("LandingPage checkout & promo pricing contracts", () => {
  it("resolves plan prices for promo active vs inactive", () => {
    expect(resolveCheckoutPlanPrice("monthly", true)).toEqual({
      amount: 35000,
      isPromoAnnual: false,
    });
    expect(resolveCheckoutPlanPrice("monthly", false)).toEqual({
      amount: 35000,
      isPromoAnnual: false,
    });
    expect(resolveCheckoutPlanPrice("semiannual", true)).toEqual({
      amount: 165000,
      isPromoAnnual: false,
    });
    expect(resolveCheckoutPlanPrice("semiannual", false)).toEqual({
      amount: 165000,
      isPromoAnnual: false,
    });
    expect(resolveCheckoutPlanPrice("annual", true)).toEqual({
      amount: ANNUAL_PROMO_PRICE_RUPIAH,
      isPromoAnnual: true,
    });
    expect(resolveCheckoutPlanPrice("annual", false)).toEqual({
      amount: 299000,
      isPromoAnnual: false,
    });
  });

  it("normalizes WA, lowercases email, and applies defaults on LandingCheckoutRequestSchema", () => {
    const parsed = LandingCheckoutRequestSchema.parse({
      name: "  Ibu Ratna  ",
      whatsapp: "0812-3456-7890",
      email: "  Ratna.Kos@Gmail.COM ",
    });

    expect(parsed).toEqual({
      name: "Ibu Ratna",
      whatsapp: "6281234567890",
      email: "ratna.kos@gmail.com",
      plan: "annual",
      variant: "a",
      ctaPosition: "cta_1_hero",
    });
  });
});

describe("contextual utilityModel helpers (TOKEN_MANDIRI vs MASUK_SEWA)", () => {
  it("formats receipt note, room rent hint, and cash category labels by utilityModel", () => {
    expect(getUtilityReceiptNote("TOKEN_MANDIRI")).toBe(
      "Sewa kamar (listrik token mandiri)"
    );
    expect(getUtilityReceiptNote("MASUK_SEWA")).toBe(
      "Sewa kamar (termasuk listrik)"
    );

    expect(getUtilityRoomRentHint("TOKEN_MANDIRI")).toContain("di luar token listrik");
    expect(getUtilityRoomRentHint("MASUK_SEWA")).toContain("sudah termasuk listrik");

    expect(getCashCategoryLabel("LISTRIK_UMUM", "TOKEN_MANDIRI")).toBe(
      "Listrik Lorong / Umum"
    );
    expect(getCashCategoryLabel("LISTRIK_UMUM", "MASUK_SEWA")).toBe(
      "Tagihan Listrik Kos (PLN)"
    );

    const masukSewaOpts = getExpenseCategoryOptions("MASUK_SEWA");
    expect(masukSewaOpts.find((o) => o.value === "LISTRIK_UMUM")?.label).toBe(
      "Tagihan Listrik Kos (PLN)"
    );
  });

  it("includes electricity context in WA reminder when utilityModel is MASUK_SEWA", () => {
    const tokenMsg = buildRentReminderMessage({
      tenantName: "Budi",
      roomCode: "A-01",
      kosName: "Kos Melati",
      billingPeriod: "2026-12",
      monthlyRent: 1100000,
      dueDay: 5,
      utilityModel: "TOKEN_MANDIRI",
    });
    expect(tokenMsg).toContain("(Kos Melati)");
    expect(tokenMsg).not.toContain("termasuk listrik");

    const includedMsg = buildRentReminderMessage({
      tenantName: "Budi",
      roomCode: "A-01",
      kosName: "Kos Melati",
      billingPeriod: "2026-12",
      monthlyRent: 1100000,
      dueDay: 5,
      utilityModel: "MASUK_SEWA",
    });
    expect(includedMsg).toContain("(Kos Melati, termasuk listrik)");
  });
});

describe("in-app 3 bonus access & customizable templates", () => {
  it("restricts bonus access to semiannual and annual plans only", () => {
    expect(hasBonusAccess("monthly")).toBe(false);
    expect(hasBonusAccess("semiannual")).toBe(true);
    expect(hasBonusAccess("annual")).toBe(true);
  });

  it("builds valid defaults adapted to kos utilityModel and validates edits", () => {
    const tokenChecklist = buildDefaultChecklistBonus({
      kosName: "Kos Melati",
      kosAddress: "Jl. Melati No. 14, Yogyakarta",
      ownerName: "Ibu Ratna",
      utilityModel: "TOKEN_MANDIRI",
    });
    const sewaChecklist = buildDefaultChecklistBonus({
      kosName: "Kos Melati",
      kosAddress: "Jl. Melati No. 14, Yogyakarta",
      ownerName: "Ibu Ratna",
      utilityModel: "MASUK_SEWA",
    });
    expect(tokenChecklist.checklistItems.some((i) => i.name.includes("Token Listrik"))).toBe(true);
    expect(sewaChecklist.checklistItems.some((i) => i.name.includes("Token Listrik"))).toBe(false);
    expect(ChecklistBonusContentSchema.safeParse(tokenChecklist).success).toBe(true);

    const rules = buildDefaultHouseRulesBonus({
      kosName: "Kos Melati",
      kosAddress: "Jl. Melati No. 14, Yogyakarta",
      ownerName: "Ibu Ratna",
      utilityModel: "MASUK_SEWA",
    });
    expect(rules.cityName).toBe("Yogyakarta");
    expect(HouseRulesBonusContentSchema.safeParse(rules).success).toBe(true);

    const guide = buildDefaultElectronicsGuideBonus({
      kosName: "Kos Melati",
      kosAddress: "Jl. Melati No. 14, Yogyakarta",
      ownerName: "Ibu Ratna",
      utilityModel: "MASUK_SEWA",
    });
    expect(guide.waTemplates[0]?.message).toContain("Kos Melati");
    expect(ElectronicsGuideBonusContentSchema.safeParse(guide).success).toBe(true);
  });
});

describe("feature flags contract (v1 production release)", () => {
  it("defaults bonuses feature flag to false", () => {
    expect(DEFAULT_FEATURE_FLAGS.bonuses).toBe(false);
    expect(resolveFeatureFlags()).toEqual({ bonuses: false });
    expect(resolveFeatureFlags({ ENABLE_BONUS_GUIDES: "" })).toEqual({ bonuses: false });
  });

  it("parses boolean feature flag strings cleanly and falls back on unknown values", () => {
    expect(resolveBooleanFeatureFlag("true", false)).toBe(true);
    expect(resolveBooleanFeatureFlag("1", false)).toBe(true);
    expect(resolveBooleanFeatureFlag(" YES ", false)).toBe(true);
    expect(resolveBooleanFeatureFlag("on", false)).toBe(true);

    expect(resolveBooleanFeatureFlag("false", true)).toBe(false);
    expect(resolveBooleanFeatureFlag("0", true)).toBe(false);
    expect(resolveBooleanFeatureFlag("off", true)).toBe(false);
    expect(resolveBooleanFeatureFlag("no", true)).toBe(false);

    expect(resolveBooleanFeatureFlag("unknown", false)).toBe(false);
    expect(resolveBooleanFeatureFlag("unknown", true)).toBe(true);
    expect(resolveBooleanFeatureFlag(undefined, false)).toBe(false);
  });

  it("prioritizes ENABLE_BONUS_GUIDES over NEXT_PUBLIC_ENABLE_BONUS_GUIDES", () => {
    expect(
      resolveFeatureFlags({
        ENABLE_BONUS_GUIDES: "false",
        NEXT_PUBLIC_ENABLE_BONUS_GUIDES: "true",
      })
    ).toEqual({ bonuses: false });

    expect(
      resolveFeatureFlags({
        ENABLE_BONUS_GUIDES: "true",
        NEXT_PUBLIC_ENABLE_BONUS_GUIDES: "false",
      })
    ).toEqual({ bonuses: true });

    expect(
      resolveFeatureFlags({
        NEXT_PUBLIC_ENABLE_BONUS_GUIDES: "true",
      })
    ).toEqual({ bonuses: true });
  });
});
