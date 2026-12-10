import { resolveFeatureFlags, type FeatureFlags } from "@bantukos/shared";

/**
 * Membaca status feature flag server secara dinamis agar mudah diubah via env
 * (`ENABLE_BONUS_GUIDES=true/false`) tanpa perlu menghapus kode fitur.
 */
export function getServerFeatureFlags(): FeatureFlags {
  return resolveFeatureFlags({
    ENABLE_BONUS_GUIDES: process.env.ENABLE_BONUS_GUIDES,
    NEXT_PUBLIC_ENABLE_BONUS_GUIDES: process.env.NEXT_PUBLIC_ENABLE_BONUS_GUIDES,
  });
}

export function isBonusesFeatureEnabled(): boolean {
  return getServerFeatureFlags().bonuses;
}
