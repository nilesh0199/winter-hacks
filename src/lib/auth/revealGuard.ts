import { NextRequest, NextResponse } from "next/server";
import { verifyPin } from "@/lib/crypto/seal";
import type { Exchange, Participant } from "@/lib/types";
import { hasRevealUnlockCookie } from "./accessCookies";
import { getSessionUser } from "./jwt";
import {
  clearFailedAttempts,
  getClientKey,
  isRateLimited,
  recordFailedAttempt,
} from "./rateLimit";

/**
 * Enforces strict privacy isolation on ALL participant portal endpoints:
 * 1) If claimed by an account (userId), ONLY that signed-in JWT user can access it.
 * 2) If protected by a personal PIN (pinHash), requires either a signed HttpOnly
 *    unlock cookie or matching x-participant-pin header (rate-limited).
 * 3) If NEITHER is set yet, BLOCKS bare URL access (401 setupLockRequired) so
 *    nobody can open a participant's match simply by pasting /r/[token].
 */
export async function authorizeRevealAccess(
  req: NextRequest,
  exchange: Exchange,
  participant: Participant
): Promise<NextResponse | null> {
  if (participant.userId) {
    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json(
        {
          accountRequired: true,
          claimedUsername: participant.claimedUsername || "owner",
          exchangeTitle: exchange.title,
          participantName: participant.name,
        },
        { status: 401 }
      );
    }
    if (session.userId !== participant.userId) {
      return NextResponse.json(
        {
          wrongAccount: true,
          claimedUsername: participant.claimedUsername || "another user",
          currentUsername: session.username,
          exchangeTitle: exchange.title,
          participantName: participant.name,
        },
        { status: 403 }
      );
    }
    return null;
  }

  if (participant.pinHash) {
    const unlockedByCookie = await hasRevealUnlockCookie(
      participant.id,
      participant.pinHash,
      req
    );
    if (unlockedByCookie) return null;

    const pinHeader = req.headers.get("x-participant-pin")?.trim();
    const rateKey = getClientKey(req, `rev:${participant.id}`);
    if (pinHeader) {
      if (isRateLimited(rateKey)) {
        return NextResponse.json(
          {
            pinRequired: true,
            exchangeTitle: exchange.title,
            participantName: participant.name,
            error: "Too many wrong PINs. Wait 5 minutes or ask your host to clear it.",
          },
          { status: 429 }
        );
      }
      if (verifyPin(pinHeader, participant.id, participant.pinHash)) {
        clearFailedAttempts(rateKey);
        return null;
      }
      recordFailedAttempt(rateKey);
    }

    return NextResponse.json(
      {
        pinRequired: true,
        exchangeTitle: exchange.title,
        participantName: participant.name,
        error: pinHeader ? "Incorrect personal PIN." : undefined,
      },
      { status: 401 }
    );
  }

  // Block bare URL access on legacy/unclaimed slots until the user locks it!
  return NextResponse.json(
    {
      setupLockRequired: true,
      exchangeTitle: exchange.title,
      participantName: participant.name,
      error: "Lock this private portal with a 4+ digit PIN or your account to open it.",
    },
    { status: 401 }
  );
}
