import crypto from "crypto";

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,24}$/;

export function validateUsername(raw: string): {
  ok: boolean;
  username: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!USERNAME_REGEX.test(trimmed)) {
    return {
      ok: false,
      username: trimmed.toLowerCase(),
      error:
        "Username must be 3–24 characters using letters, numbers, '.', '_', or '-'.",
    };
  }
  return { ok: true, username: trimmed.toLowerCase() };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
