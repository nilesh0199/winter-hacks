import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { sanitizeForOrganizer } from "@/lib/sanitize";
import { storage } from "@/lib/storage/fileStore";

/**
 * Allows an organizer to clear a participant's forgotten personal PIN lock
 * without ever exposing who that participant drew or is paired with.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const existing = await storage.getExchangeByOrganizerCode(code);
  if (!existing) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }
  const denied = await authorizeOrganizerAccess(req, existing);
  if (denied) return denied;

  const body = (await req.json()) as { participantId?: string };
  if (!body.participantId) {
    return NextResponse.json(
      { error: "participantId is required." },
      { status: 400 }
    );
  }

  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    participants: curr.participants.map((p) =>
      p.id === body.participantId ? { ...p, pinHash: undefined } : p
    ),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  return NextResponse.json(sanitizeForOrganizer(updated));
}
