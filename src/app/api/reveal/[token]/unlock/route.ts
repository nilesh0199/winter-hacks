import { NextRequest, NextResponse } from "next/server";
import { attachRevealUnlockCookie } from "@/lib/auth/accessCookies";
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
 * Verifies a participant's personal PIN (or lets them lock a legacy unprotected
 * slot with a new 4+ digit PIN / signed-in account) and issues a signed HttpOnly cookie.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }

  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId);
  if (!self) {
    return NextResponse.json({ error: "Participant not found." }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    pin?: string;
    claimAccount?: boolean;
  };
  const pin = (body.pin ?? "").trim();

  if (self.userId) {
    const session = await getSessionUser(req);
    if (!session || session.userId !== self.userId) {
      return NextResponse.json(
        { error: `Sign in as @${self.claimedUsername || "the owner"} to unlock.` },
        { status: 403 }
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (self.pinHash) {
    const rateKey = getClientKey(req, `rev:${self.id}`);
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        { error: "Too many wrong PINs. Wait 5 minutes or ask your host to clear it." },
        { status: 429 }
      );
    }
    if (!pin || !verifyPin(pin, self.id, self.pinHash)) {
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        { error: "Incorrect personal PIN." },
        { status: 401 }
      );
    }
    clearFailedAttempts(rateKey);
    const res = NextResponse.json({ ok: true });
    attachRevealUnlockCookie(res, req, self.id, self.pinHash);
    return res;
  }

  // Legacy unprotected slot: require claiming with signed-in account OR setting a 4+ digit PIN
  if (body.claimAccount) {
    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json(
        { error: "Sign in first to lock this portal to your account." },
        { status: 401 }
      );
    }
    await storage.updateExchange(exchange.id, (curr) => ({
      ...curr,
      participants: curr.participants.map((p) =>
        p.id === self.id && !p.userId && !p.pinHash
          ? {
              ...p,
              userId: session.userId,
              claimedUsername: session.username,
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    }));
    return NextResponse.json({ ok: true, claimed: true });
  }

  if (pin.length < 4) {
    return NextResponse.json(
      { error: "Choose a personal PIN of at least 4 digits to protect your portal." },
      { status: 400 }
    );
  }

  const nextHash = hashPin(pin, self.id);
  await storage.updateExchange(exchange.id, (curr) => ({
    ...curr,
    participants: curr.participants.map((p) =>
      p.id === self.id && !p.userId && !p.pinHash
        ? { ...p, pinHash: nextHash, updatedAt: new Date().toISOString() }
        : p
    ),
  }));

  const res = NextResponse.json({ ok: true, locked: true });
  attachRevealUnlockCookie(res, req, self.id, nextHash);
  return res;
}
