import { resolveFeatureFlags, type FeatureFlags } from "@bantukos/shared";

/**
 * Membaca status feature flag pada Next.js Landing Page (Server Components & Route Handlers).
 * Pada rilis produksi pertama (v1), `bonuses` bernilai `false` secara bawaan.
 * Set `ENABLE_BONUS_GUIDES=true` untuk mengaktifkan kembali fitur bonus tanpa mengubah kode.
 */
export function getLandingFeatureFlags(): FeatureFlags {
  return resolveFeatureFlags({
    ENABLE_BONUS_GUIDES: process.env.ENABLE_BONUS_GUIDES,
    NEXT_PUBLIC_ENABLE_BONUS_GUIDES: process.env.NEXT_PUBLIC_ENABLE_BONUS_GUIDES,
  });
}

export function isBonusesFeatureEnabled(): boolean {
  return getLandingFeatureFlags().bonuses;
}
