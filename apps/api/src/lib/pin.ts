import crypto from "node:crypto";

/**
 * Skema hashing PIN 6 angka seragam dengan proyek ../LandingPage:
 * crypto.scryptSync(pin, salt, 64) dengan salt acak 16 byte hex.
 */
export function hashPin(pin: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pin, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPin(pin: string, pinHash: string, pinSalt: string): boolean {
  const { hash } = hashPin(pin, pinSalt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(pinHash, "hex");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}
