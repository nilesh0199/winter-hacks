import type { NextRequest } from "next/server";

interface AttemptBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, AttemptBucket>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 5 * 60 * 1000;

export function getClientKey(req: NextRequest, scope: string): string {
  const fwd = req.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0].trim() : "local";
  return `${scope}:${ip}`;
}

export function isRateLimited(key: string): boolean {
  const entry = buckets.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    buckets.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function clearFailedAttempts(key: string): void {
  buckets.delete(key);
}
