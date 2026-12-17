import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/jwt";
import { verifyPin } from "@/lib/crypto/seal";
import type { Exchange, Participant } from "@/lib/types";

/**
 * Enforces strict privacy isolation on participant portal endpoints:
 * 1) If the portal is claimed by an account (participant.userId), ONLY that
 *    signed-in JWT user can access it — blocking even an organizer holding the URL.
 * 2) Otherwise, if a personal PIN is set, requires a matching x-participant-pin header.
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
    const pinHeader = req.headers.get("x-participant-pin");
    if (!pinHeader || !verifyPin(pinHeader, participant.id, participant.pinHash)) {
      return NextResponse.json(
        {
          pinRequired: true,
          exchangeTitle: exchange.title,
          participantName: participant.name,
        },
        { status: 401 }
      );
    }
  }

  return null;
}
