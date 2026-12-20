import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/jwt";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { generateId, generateToken } from "@/lib/crypto/seal";
import { pickRandomCodename } from "@/lib/festive";
import { sanitizeForOrganizer } from "@/lib/sanitize";
import { storage } from "@/lib/storage/fileStore";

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
  if (existing.status === "drawn") {
    return NextResponse.json(
      {
        error:
          "Draw is already locked. Use Dropout Repair to handle participants leaving.",
      },
      { status: 409 }
    );
  }

  const body = (await req.json()) as {
    name?: string;
    city?: string;
    timezone?: string;
    joinAsHost?: boolean;
  };

  if (body.joinAsHost) {
    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json(
        { error: "Sign in first to join directly as the host." },
        { status: 401 }
      );
    }
    const alreadyIn = existing.participants.some(
      (p) =>
        p.status === "active" &&
        (p.userId === session.userId || p.claimedUsername === session.username)
    );
    if (alreadyIn) {
      return NextResponse.json(sanitizeForOrganizer(existing));
    }

    const now = new Date().toISOString();
    const hostName = (body.name ?? "").trim() || session.displayName || session.username;
    const updated = await storage.updateExchange(existing.id, (curr) => ({
      ...curr,
      participants: [
        {
          id: generateId("part"),
          name: hostName,
          city: (body.city ?? "").trim() || undefined,
          timezone: (body.timezone ?? curr.hostTimezone ?? "Asia/Kolkata").trim() || "Asia/Kolkata",
          status: "active",
          revealToken: generateToken(16),
          userId: session.userId,
          claimedUsername: session.username,
          santaCodename: pickRandomCodename(),
          hasRevealed: false,
          assignmentVersion: 0,
          wishlist: [],
          updatedAt: now,
        },
        ...curr.participants,
      ],
    }));

    if (!updated) {
      return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
    }
    return NextResponse.json(sanitizeForOrganizer(updated));
  }

  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json(
      { error: "Participant name is required." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    participants: [
      ...curr.participants,
      {
        id: generateId("part"),
        name,
        city: (body.city ?? "").trim() || undefined,
        timezone: (body.timezone ?? "Asia/Kolkata").trim() || "Asia/Kolkata",
        status: "active",
        revealToken: generateToken(16),
        hasRevealed: false,
        assignmentVersion: 0,
        wishlist: [],
        updatedAt: now,
      },
    ],
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }
  return NextResponse.json(sanitizeForOrganizer(updated));
}

export async function DELETE(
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
  if (existing.status === "drawn") {
    return NextResponse.json(
      { error: "Cannot delete participants after draw. Use Dropout Repair." },
      { status: 409 }
    );
  }

  const participantId = req.nextUrl.searchParams.get("participantId");
  if (!participantId) {
    return NextResponse.json(
      { error: "participantId query parameter is required." },
      { status: 400 }
    );
  }

  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    participants: curr.participants.filter((p) => p.id !== participantId),
    exclusions: curr.exclusions.filter(
      (e) => e.giverId !== participantId && e.receiverId !== participantId
    ),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }
  return NextResponse.json(sanitizeForOrganizer(updated));
}
