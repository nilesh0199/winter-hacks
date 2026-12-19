import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { generateId, generateToken } from "@/lib/crypto/seal";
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
  };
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
