import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

const ORG_COOKIE = "sss_org_unlock";
const REVEAL_COOKIE = "sss_reveal_unlock";
const MAX_ITEMS = 12;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function getCookieSecret(): Buffer {
  const raw =
    process.env.JWT_SECRET ||
    process.env.APP_SEAL_SECRET ||
    "dev-only-unlock-cookie-secret-change-in-aws";
  return crypto.createHash("sha256").update(`unlock:${raw}`).digest();
}

function signGrant(scope: "org" | "reveal", id: string, pinHash: string): string {
  const fingerprint = pinHash.slice(0, 12);
  const body = `${scope}:${id}:${fingerprint}`;
  const sig = crypto
    .createHmac("sha256", getCookieSecret())
    .update(body)
    .digest("base64url")
    .slice(0, 24);
  return `${body}:${sig}`;
}

function safeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function parseGrantList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

export async function readUnlockCookie(
  name: string,
  req?: NextRequest
): Promise<string[]> {
  try {
    const val = req
      ? req.cookies.get(name)?.value
      : (await cookies()).get(name)?.value;
    return parseGrantList(val);
  } catch {
    return [];
  }
}

export async function hasOrganizerUnlockCookie(
  exchangeId: string,
  pinHash: string,
  req?: NextRequest
): Promise<boolean> {
  const expected = signGrant("org", exchangeId, pinHash);
  const list = await readUnlockCookie(ORG_COOKIE, req);
  return list.some((item) => safeEqualStr(item, expected));
}

export async function hasRevealUnlockCookie(
  participantId: string,
  pinHash: string,
  req?: NextRequest
): Promise<boolean> {
  const expected = signGrant("reveal", participantId, pinHash);
  const list = await readUnlockCookie(REVEAL_COOKIE, req);
  return list.some((item) => safeEqualStr(item, expected));
}

export function shouldUseSecureCookie(req?: NextRequest): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  if (!req) return true;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto === "https" || req.nextUrl.protocol === "https:") return true;
  const host = (req.headers.get("host") || req.nextUrl.hostname || "").split(":")[0].toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") return false;
  return true;
}

export function attachOrganizerUnlockCookie(
  res: NextResponse,
  req: NextRequest,
  exchangeId: string,
  pinHash: string
): void {
  const grant = signGrant("org", exchangeId, pinHash);
  const existing = parseGrantList(req.cookies.get(ORG_COOKIE)?.value).filter(
    (item) => !item.startsWith(`org:${exchangeId}:`)
  );
  const next = [grant, ...existing].slice(0, MAX_ITEMS).join(",");
  res.cookies.set(ORG_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    secure: shouldUseSecureCookie(req),
  });
}

export function attachRevealUnlockCookie(
  res: NextResponse,
  req: NextRequest,
  participantId: string,
  pinHash: string
): void {
  const grant = signGrant("reveal", participantId, pinHash);
  const existing = parseGrantList(req.cookies.get(REVEAL_COOKIE)?.value).filter(
    (item) => !item.startsWith(`reveal:${participantId}:`)
  );
  const next = [grant, ...existing].slice(0, MAX_ITEMS).join(",");
  res.cookies.set(REVEAL_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    secure: shouldUseSecureCookie(req),
  });
}
