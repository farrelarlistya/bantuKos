import {
  ActivationInspectResponseSchema,
  AdminExtendSubscriptionResponseSchema,
  AdminOwnersResponseSchema,
  AdminResetPinResponseSchema,
  AuthSessionResponseSchema,
  BonusDetailResponseSchema,
  BonusListResponseSchema,
  CashLedgerMonthlyResponseSchema,
  CreateExpenseResponseSchema,
  DashboardBerandaResponseSchema,
  DevResetDemoResponseSchema,
  DevStateResponseSchema,
  KosProfileResponseSchema,
  PublicReceiptDetailSchema,
  ReceiptDetailSchema,
  RecordRentPaymentResponseSchema,
  RenewSubscriptionResponseSchema,
  RoomDetailResponseSchema,
  RoomListResponseSchema,
  SubscriptionStatusResponseSchema,
  VoidCashEntryResponseSchema,
  VoidReceiptResponseSchema,
  type ActivationInspectResponse,
  type AdminExtendSubscriptionResponse,
  type AdminOwnersResponse,
  type AdminResetPinResponse,
  type AuthSessionResponse,
  type BonusDetailResponse,
  type BonusListResponse,
  type BonusSlug,
  type CashLedgerMonthlyResponse,
  type ChangePinRequest,
  type CompleteActivationRequest,
  type CreateExpenseRequest,
  type CreateExpenseResponse,
  type DashboardBerandaResponse,
  type DevResetDemoResponse,
  type DevStateResponse,
  type KosProfileResponse,
  type LoginRequest,
  type PlanCode,
  type PublicReceiptDetail,
  type ReceiptDetail,
  type RecordRentPaymentResponse,
  type RenewSubscriptionResponse,
  type RoomDetailResponse,
  type RoomListResponse,
  type RoomMutationInput,
  type SimulateLandingPaymentRequest,
  type SubscriptionStatusResponse,
  type UpdateKosProfileRequest,
  type VoidCashEntryResponse,
  type VoidReceiptResponse,
} from "@bantukos/shared";

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(
  url: string,
  init?: RequestInit,
  fallbackError = "Permintaan belum dapat diproses. Silakan coba lagi."
): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = fallbackError;
    let fieldErrors: Record<string, string> | undefined;
    try {
      const body = (await response.json()) as {
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (body.error) message = body.error;
      if (body.fieldErrors) fieldErrors = body.fieldErrors;
    } catch {
      // Gunakan pesan ramah default
    }
    throw new ApiError(message, response.status, fieldErrors);
  }

  return (await response.json()) as T;
}

export async function fetchSession(): Promise<AuthSessionResponse | null> {
  try {
    const raw = await requestJson<unknown>(
      "/api/auth/me",
      { method: "GET" },
      "Sesi masuk berakhir. Silakan masuk lagi."
    );
    return AuthSessionResponseSchema.parse(raw);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export async function loginWithPin(input: LoginRequest): Promise<AuthSessionResponse> {
  const raw = await requestJson<unknown>(
    "/api/auth/login",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "Gagal masuk ke akun. Periksa Nomor WA dan PIN 6 angka Anda."
  );
  return AuthSessionResponseSchema.parse(raw);
}

export async function logoutSession(): Promise<void> {
  await requestJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export async function changePin(input: ChangePinRequest): Promise<{ message: string }> {
  return requestJson<{ ok: boolean; message: string }>(
    "/api/auth/change-pin",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "Gagal memperbarui PIN 6 angka."
  );
}

export async function requestRecoveryEmail(
  email: string
): Promise<{ ok: boolean; message: string; demoActionPath?: string }> {
  return requestJson<{ ok: boolean; message: string; demoActionPath?: string }>(
    "/api/auth/recovery/request",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    },
    "Gagal mengirim tautan pemulihan. Periksa alamat email Anda."
  );
}

export async function inspectActivationToken(
  token: string
): Promise<ActivationInspectResponse> {
  const raw = await requestJson<unknown>(
    `/api/auth/activation/${encodeURIComponent(token)}`,
    { method: "GET" },
    "Tautan aktivasi tidak valid atau sudah kedaluwarsa."
  );
  return ActivationInspectResponseSchema.parse(raw);
}

export async function completeActivation(
  input: CompleteActivationRequest
): Promise<AuthSessionResponse> {
  const raw = await requestJson<unknown>(
    "/api/auth/activation/complete",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "Gagal mengaktifkan akun. Silakan periksa isian Anda."
  );
  return AuthSessionResponseSchema.parse(raw);
}

export async function simulateLandingPayment(
  input: SimulateLandingPaymentRequest
): Promise<{
  ok: boolean;
  message: string;
  token: string;
  actionPath: string;
  actionUrl: string;
  user: {
    name: string;
    whatsapp: string;
    email: string;
    plan: string;
  };
}> {
  return requestJson(
    "/api/auth/simulate-landing-payment",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "Gagal menjalankan simulasi pembayaran LandingPage."
  );
}

export async function fetchAdminOverview(): Promise<{
  ok: boolean;
  admin: { name: string; whatsapp: string };
  ownerCount: number;
  serverDateIso: string;
}> {
  return requestJson(
    "/api/admin/overview",
    { method: "GET" },
    "Gagal memuat ringkasan Admin."
  );
}

export async function fetchBeranda(): Promise<DashboardBerandaResponse> {
  const raw = await requestJson<unknown>(
    "/api/dashboard/beranda",
    { method: "GET" },
    "Gagal memuat data kos. Silakan coba muat ulang."
  );
  return DashboardBerandaResponseSchema.parse(raw);
}

export async function fetchKosProfile(): Promise<KosProfileResponse> {
  const raw = await requestJson<unknown>(
    "/api/kos",
    { method: "GET" },
    "Gagal memuat profil kos."
  );
  return KosProfileResponseSchema.parse(raw);
}

export async function updateKosProfile(
  input: UpdateKosProfileRequest
): Promise<KosProfileResponse> {
  const raw = await requestJson<unknown>(
    "/api/kos",
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
    "Gagal menyimpan profil kos. Silakan periksa isian Anda."
  );
  return KosProfileResponseSchema.parse(raw);
}

export async function fetchRooms(params?: {
  q?: string;
  status?: string;
}): Promise<RoomListResponse> {
  const search = new URLSearchParams();
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (params?.status && params.status !== "ALL") search.set("status", params.status);
  const qs = search.toString();
  const raw = await requestJson<unknown>(
    `/api/rooms${qs ? `?${qs}` : ""}`,
    { method: "GET" },
    "Gagal memuat daftar kamar."
  );
  return RoomListResponseSchema.parse(raw);
}

export async function createRoom(input: RoomMutationInput): Promise<{ id: string }> {
  return requestJson<{ id: string }>(
    "/api/rooms",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "Gagal menambah kamar baru. Silakan periksa isian Anda."
  );
}

export async function fetchRoomDetail(id: string): Promise<RoomDetailResponse> {
  const raw = await requestJson<unknown>(
    `/api/rooms/${encodeURIComponent(id)}`,
    { method: "GET" },
    "Gagal memuat detail kamar."
  );
  return RoomDetailResponseSchema.parse(raw);
}

export async function updateRoom(
  id: string,
  input: RoomMutationInput
): Promise<{ id: string }> {
  return requestJson<{ id: string }>(
    `/api/rooms/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
    "Gagal menyimpan perubahan kamar."
  );
}

export async function moveOutTenant(
  id: string,
  note?: string
): Promise<{ ok: boolean; message: string }> {
  return requestJson<{ ok: boolean; message: string }>(
    `/api/rooms/${encodeURIComponent(id)}/move-out`,
    {
      method: "POST",
      body: JSON.stringify({ note: note?.trim() || undefined }),
    },
    "Gagal mencatat penghuni pindah keluar."
  );
}

// ==========================================
// API M3: Pembayaran Lunas, Kuitansi PDF, & Buku Kas
// ==========================================

export async function recordRoomPayment(
  roomId: string,
  billingPeriod?: string
): Promise<RecordRentPaymentResponse> {
  const raw = await requestJson<unknown>(
    `/api/rooms/${encodeURIComponent(roomId)}/pay`,
    {
      method: "POST",
      body: JSON.stringify(billingPeriod ? { billingPeriod } : {}),
    },
    "Gagal mencatat pembayaran lunas. Silakan coba lagi."
  );
  return RecordRentPaymentResponseSchema.parse(raw);
}

export async function fetchReceiptDetail(code: string): Promise<ReceiptDetail> {
  const raw = await requestJson<unknown>(
    `/api/receipts/${encodeURIComponent(code)}`,
    { method: "GET" },
    "Gagal memuat data kuitansi."
  );
  return ReceiptDetailSchema.parse(raw);
}

export async function fetchPublicReceipt(code: string): Promise<PublicReceiptDetail> {
  const raw = await requestJson<unknown>(
    `/api/public/receipts/${encodeURIComponent(code)}`,
    { method: "GET" },
    "Nomor kuitansi tidak ditemukan. Periksa kembali tautan yang Anda terima."
  );
  return PublicReceiptDetailSchema.parse(raw);
}

export function getOwnerReceiptPdfUrl(code: string, download = false): string {
  const base = `/api/receipts/${encodeURIComponent(code)}/pdf`;
  return download ? `${base}?download=1` : base;
}

export function getPublicReceiptPdfUrl(code: string, download = false): string {
  const base = `/api/public/receipts/${encodeURIComponent(code)}/pdf`;
  return download ? `${base}?download=1` : base;
}

export async function fetchMonthlyCash(period?: string): Promise<CashLedgerMonthlyResponse> {
  const qs = period ? `?period=${encodeURIComponent(period)}` : "";
  const raw = await requestJson<unknown>(
    `/api/cash${qs}`,
    { method: "GET" },
    "Gagal memuat Buku Kas Kos. Silakan coba muat ulang."
  );
  return CashLedgerMonthlyResponseSchema.parse(raw);
}

export async function createCashExpense(
  input: CreateExpenseRequest
): Promise<CreateExpenseResponse> {
  const raw = await requestJson<unknown>(
    "/api/cash/expenses",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "Gagal mencatat pengeluaran kas. Periksa kembali isian Anda."
  );
  return CreateExpenseResponseSchema.parse(raw);
}

// ==========================================
// API M4: Koreksi Kas, Perpanjangan Paket, Admin, & /dev
// ==========================================

export async function voidCashEntry(
  entryId: string,
  reason: string
): Promise<VoidCashEntryResponse> {
  const raw = await requestJson<unknown>(
    `/api/cash/entries/${encodeURIComponent(entryId)}/void`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    },
    "Gagal membatalkan catatan kas. Silakan coba lagi."
  );
  return VoidCashEntryResponseSchema.parse(raw);
}

export async function voidReceipt(
  receiptCode: string,
  reason: string
): Promise<VoidReceiptResponse> {
  const raw = await requestJson<unknown>(
    `/api/receipts/${encodeURIComponent(receiptCode)}/void`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    },
    "Gagal membatalkan kuitansi. Silakan coba lagi."
  );
  return VoidReceiptResponseSchema.parse(raw);
}

export async function fetchSubscriptionStatus(): Promise<SubscriptionStatusResponse> {
  const raw = await requestJson<unknown>(
    "/api/subscription",
    { method: "GET" },
    "Gagal memuat status paket langganan."
  );
  return SubscriptionStatusResponseSchema.parse(raw);
}

export async function renewSubscription(
  plan: PlanCode
): Promise<RenewSubscriptionResponse> {
  const raw = await requestJson<unknown>(
    "/api/subscription/renew",
    {
      method: "POST",
      body: JSON.stringify({ plan }),
    },
    "Gagal memproses perpanjangan paket. Silakan coba lagi."
  );
  return RenewSubscriptionResponseSchema.parse(raw);
}

export async function fetchAdminOwners(params?: {
  q?: string;
  status?: string;
}): Promise<AdminOwnersResponse> {
  const search = new URLSearchParams();
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (params?.status && params.status !== "ALL") search.set("status", params.status);
  const qs = search.toString();
  const raw = await requestJson<unknown>(
    `/api/admin/owners${qs ? `?${qs}` : ""}`,
    { method: "GET" },
    "Gagal memuat daftar pemilik kos."
  );
  return AdminOwnersResponseSchema.parse(raw);
}

export async function adminResetOwnerPin(
  ownerId: string,
  newPin: string
): Promise<AdminResetPinResponse> {
  const raw = await requestJson<unknown>(
    `/api/admin/owners/${encodeURIComponent(ownerId)}/reset-pin`,
    {
      method: "POST",
      body: JSON.stringify({ newPin }),
    },
    "Gagal mengatur ulang PIN 6 angka."
  );
  return AdminResetPinResponseSchema.parse(raw);
}

export async function adminExtendOwnerSubscription(
  ownerId: string,
  plan: PlanCode,
  note?: string
): Promise<AdminExtendSubscriptionResponse> {
  const raw = await requestJson<unknown>(
    `/api/admin/owners/${encodeURIComponent(ownerId)}/extend-subscription`,
    {
      method: "POST",
      body: JSON.stringify({
        plan,
        note: note?.trim() || undefined,
      }),
    },
    "Gagal menambahkan masa aktif akun."
  );
  return AdminExtendSubscriptionResponseSchema.parse(raw);
}

export async function fetchDevState(): Promise<DevStateResponse> {
  const raw = await requestJson<unknown>(
    "/api/dev/state",
    { method: "GET" },
    "Panel kontrol demo tidak tersedia."
  );
  return DevStateResponseSchema.parse(raw);
}

export async function devShiftClock(
  deltaDays: number
): Promise<{ ok: boolean; message: string; state: DevStateResponse }> {
  const raw = await requestJson<{ ok: boolean; message: string; state: unknown }>(
    "/api/dev/clock/shift",
    {
      method: "POST",
      body: JSON.stringify({ deltaDays }),
    },
    "Gagal menggeser tanggal simulasi."
  );
  return {
    ok: raw.ok,
    message: raw.message,
    state: DevStateResponseSchema.parse(raw.state),
  };
}

export async function devResetClock(): Promise<{
  ok: boolean;
  message: string;
  state: DevStateResponse;
}> {
  const raw = await requestJson<{ ok: boolean; message: string; state: unknown }>(
    "/api/dev/clock/reset",
    { method: "POST" },
    "Gagal mengembalikan tanggal ke hari ini."
  );
  return {
    ok: raw.ok,
    message: raw.message,
    state: DevStateResponseSchema.parse(raw.state),
  };
}

export async function devSimulateExpire(): Promise<{
  ok: boolean;
  message: string;
  state: DevStateResponse;
}> {
  const raw = await requestJson<{ ok: boolean; message: string; state: unknown }>(
    "/api/dev/simulate-expire",
    { method: "POST" },
    "Gagal mensimulasikan masa paket berakhir."
  );
  return {
    ok: raw.ok,
    message: raw.message,
    state: DevStateResponseSchema.parse(raw.state),
  };
}

export async function devResetDemo(): Promise<DevResetDemoResponse> {
  const raw = await requestJson<unknown>(
    "/api/dev/reset-demo",
    { method: "POST" },
    "Gagal mereset data demo."
  );
  return DevResetDemoResponseSchema.parse(raw);
}

// ==========================================
// API Panduan Bonus Pemilik Kos (6 Bulan & 1 Tahun)
// ==========================================

export async function fetchBonusList(): Promise<BonusListResponse> {
  const raw = await requestJson<unknown>(
    "/api/bonuses",
    { method: "GET" },
    "Gagal memuat daftar panduan bonus."
  );
  return BonusListResponseSchema.parse(raw);
}

export async function fetchBonusDetail(slug: BonusSlug): Promise<BonusDetailResponse> {
  const raw = await requestJson<unknown>(
    `/api/bonuses/${encodeURIComponent(slug)}`,
    { method: "GET" },
    "Gagal memuat isi panduan bonus."
  );
  return BonusDetailResponseSchema.parse(raw);
}

export async function saveBonusContent(
  slug: BonusSlug,
  content: unknown
): Promise<{ ok: boolean; message: string; document: BonusDetailResponse }> {
  const raw = await requestJson<{ ok: boolean; message: string; document: unknown }>(
    `/api/bonuses/${encodeURIComponent(slug)}`,
    {
      method: "PUT",
      body: JSON.stringify(content),
    },
    "Gagal menyimpan penyesuaian panduan bonus."
  );
  return {
    ok: raw.ok,
    message: raw.message,
    document: BonusDetailResponseSchema.parse(raw.document),
  };
}

export async function resetBonusContent(
  slug: BonusSlug
): Promise<{ ok: boolean; message: string; document: BonusDetailResponse }> {
  const raw = await requestJson<{ ok: boolean; message: string; document: unknown }>(
    `/api/bonuses/${encodeURIComponent(slug)}/reset`,
    { method: "POST" },
    "Gagal mengembalikan panduan ke draf bawaan."
  );
  return {
    ok: raw.ok,
    message: raw.message,
    document: BonusDetailResponseSchema.parse(raw.document),
  };
}

export function getBonusPdfUrl(slug: BonusSlug, download = true): string {
  const base = `/api/bonuses/${encodeURIComponent(slug)}/pdf`;
  return download ? `${base}?download=1` : base;
}
