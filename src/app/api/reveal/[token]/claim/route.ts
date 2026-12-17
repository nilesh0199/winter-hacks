import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/jwt";
import { authorizeRevealAccess } from "@/lib/auth/revealGuard";
import { storage } from "@/lib/storage/fileStore";

/**
 * Binds an invite/reveal portal exclusively to the signed-in JWT user account
 * so even the organizer holding the link cannot view or modify it.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in first to link this portal to your account." },
      { status: 401 }
    );
  }

  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }

  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId)!;

  // Enforce existing PIN or account lock before claiming
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;

  const updated = await storage.updateExchange(exchange.id, (curr) => ({
    ...curr,
    participants: curr.participants.map((p) =>
      p.id === participantId
        ? {
            ...p,
            userId: session.userId,
            claimedUsername: session.username,
          }
        : p
    ),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    claimedUsername: session.username,
  });
}
