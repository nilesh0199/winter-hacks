import crypto from "crypto";

function getSecretKey(): Buffer {
  const raw =
    process.env.APP_SEAL_SECRET ||
    "dev-only-secret-santa-sorted-seal-key-change-in-aws";
  return crypto.createHash("sha256").update(raw).digest();
}

export function generateToken(byteLength = 18): string {
  return crypto.randomBytes(byteLength).toString("base64url");
}

export function generateId(prefix = "id"): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export function hashPin(pin: string, salt: string): string {
  return crypto
    .createHmac("sha256", getSecretKey())
    .update(`${salt}:${pin}`)
    .digest("hex");
}

export function verifyPin(pin: string, salt: string, expectedHash: string): boolean {
  const candidate = hashPin(pin, salt);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Seals an assignment payload with AES-256-GCM so plaintext matches are
 * never stored on disk or exposed via organizer endpoints.
 */
export function sealAssignment(payload: {
  receiverId: string;
  version: number;
}): string {
  const key = getSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function unsealAssignment(sealed: string): {
  receiverId: string;
  version: number;
} {
  const [ivB64, tagB64, dataB64] = sealed.split(".");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed sealed assignment");
  }
  const key = getSecretKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as {
    receiverId: string;
    version: number;
  };
}

/**
 * Derives an opaque thread identifier for an active (giver -> receiver) edge
 * so anonymous messages never reveal who is paired with whom on disk.
 */
export function deriveThreadKey(
  exchangeId: string,
  giverId: string,
  receiverId: string
): string {
  return crypto
    .createHmac("sha256", getSecretKey())
    .update(`${exchangeId}:${giverId}:${receiverId}`)
    .digest("hex");
}
