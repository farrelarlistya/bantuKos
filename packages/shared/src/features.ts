import { z } from "zod";

export const FeatureFlagsSchema = z.object({
  bonuses: z.boolean(),
});

export type FeatureFlags = z.infer<typeof FeatureFlagsSchema>;

/**
 * Pengaturan fitur bawaan untuk rilis produksi pertama (v1):
 * - `bonuses: false` menonaktifkan sementara fitur 3 Panduan Bonus di Landing Page, API, Email, dan PWA.
 * Ubah ke `true` atau set env `ENABLE_BONUS_GUIDES=true` untuk mengaktifkan kembali seluruh fitur bonus.
 */
export const DEFAULT_FEATURE_FLAGS: Readonly<FeatureFlags> = {
  bonuses: false,
};

export function resolveBooleanFeatureFlag(
  raw: string | undefined,
  fallback: boolean
): boolean {
  if (typeof raw !== "string") return fallback;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return fallback;
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return fallback;
}

export interface FeatureFlagEnvInput {
  ENABLE_BONUS_GUIDES?: string;
  NEXT_PUBLIC_ENABLE_BONUS_GUIDES?: string;
}

export function resolveFeatureFlags(env?: FeatureFlagEnvInput): FeatureFlags {
  const bonusRaw =
    env?.ENABLE_BONUS_GUIDES !== undefined && env.ENABLE_BONUS_GUIDES.trim() !== ""
      ? env.ENABLE_BONUS_GUIDES
      : env?.NEXT_PUBLIC_ENABLE_BONUS_GUIDES;

  return {
    bonuses: resolveBooleanFeatureFlag(bonusRaw, DEFAULT_FEATURE_FLAGS.bonuses),
  };
}
