import {
  DashboardBerandaResponseSchema,
  type DashboardBerandaResponse,
} from "@bantukos/shared";

export async function fetchBeranda(): Promise<DashboardBerandaResponse> {
  const response = await fetch("/api/dashboard/beranda", {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    let message = "Gagal memuat data kos. Silakan coba muat ulang.";
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } catch {
      // Gunakan pesan ramah default
    }
    throw new Error(message);
  }

  const raw: unknown = await response.json();
  return DashboardBerandaResponseSchema.parse(raw);
}
