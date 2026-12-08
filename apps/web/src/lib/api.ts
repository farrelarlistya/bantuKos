import {
  ActivationInspectResponseSchema,
  AuthSessionResponseSchema,
  DashboardBerandaResponseSchema,
  KosProfileResponseSchema,
  RoomDetailResponseSchema,
  RoomListResponseSchema,
  type ActivationInspectResponse,
  type AuthSessionResponse,
  type ChangePinRequest,
  type CompleteActivationRequest,
  type DashboardBerandaResponse,
  type KosProfileResponse,
  type LoginRequest,
  type RoomDetailResponse,
  type RoomListResponse,
  type RoomMutationInput,
  type SimulateLandingPaymentRequest,
  type UpdateKosProfileRequest,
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
