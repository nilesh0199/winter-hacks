import { NextRequest, NextResponse } from "next/server";
import { attachOrganizerUnlockCookie } from "@/lib/auth/accessCookies";
import { getSessionUser } from "@/lib/auth/jwt";
import {
  clearFailedAttempts,
  getClientKey,
  isRateLimited,
  recordFailedAttempt,
} from "@/lib/auth/rateLimit";
import { hashPin, verifyPin } from "@/lib/crypto/seal";
import { storage } from "@/lib/storage/fileStore";

/**
 * Verifies an organizer passcode (or sets the initial passcode / account lock on
 * a legacy unlocked room) and attaches a signed HttpOnly cookie so page reloads
 * stay unlocked without exposing passcodes in the URL.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const exchange = await storage.getExchangeByOrganizerCode(code);
  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    pin?: string;
    claimAccount?: boolean;
  };
  const pin = (body.pin ?? "").trim();

  if (exchange.ownerUserId) {
    const session = await getSessionUser(req);
    if (!session || session.userId !== exchange.ownerUserId) {
      return NextResponse.json(
        { error: `Sign in as @${exchange.ownerUsername || "the host"} to unlock.` },
        { status: 403 }
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (exchange.organizerPinHash) {
    const rateKey = getClientKey(req, `org:${exchange.id}`);
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: "Too many wrong passcodes. Please wait 5 minutes and try again." },
        { status: 429 }
      );
    }
    if (!pin || !verifyPin(pin, exchange.id, exchange.organizerPinHash)) {
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        { error: "Incorrect host passcode." },
        { status: 401 }
      );
    }
    clearFailedAttempts(rateKey);
    const res = NextResponse.json({ ok: true });
    attachOrganizerUnlockCookie(res, req, exchange.id, exchange.organizerPinHash);
    return res;
  }

  // Legacy unprotected room: require claiming by account OR setting a 4+ char passcode
  if (body.claimAccount) {
    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json(
        { error: "Sign in first to lock this workspace to your account." },
        { status: 401 }
      );
    }
    await storage.updateExchange(exchange.id, (curr) =>
      curr.ownerUserId || curr.organizerPinHash
        ? curr
        : {
            ...curr,
            ownerUserId: session.userId,
            ownerUsername: session.username,
          }
    );
    return NextResponse.json({ ok: true, claimed: true });
  }

  if (pin.length < 4) {
    return NextResponse.json(
      { error: "Set a host passcode of at least 4 characters to lock this room." },
      { status: 400 }
    );
  }

  const nextHash = hashPin(pin, exchange.id);
  const updated = await storage.updateExchange(exchange.id, (curr) =>
    curr.ownerUserId || curr.organizerPinHash
      ? curr
      : { ...curr, organizerPinHash: nextHash }
  );
  if (!updated || !updated.organizerPinHash) {
    return NextResponse.json({ error: "Could not lock workspace." }, { status: 409 });
  }

  const res = NextResponse.json({ ok: true, locked: true });
  attachOrganizerUnlockCookie(res, req, updated.id, updated.organizerPinHash);
  return res;
}
