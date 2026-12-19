import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { sealAssignment } from "@/lib/crypto/seal";
import { solveFairMatching } from "@/lib/matching/solver";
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
      { error: "Assignments have already been drawn." },
      { status: 409 }
    );
  }

  const result = solveFairMatching(
    existing.participants,
    existing.exclusions,
    existing.minCycleLength
  );

  if (!result.ok || !result.assignments) {
    return NextResponse.json(
      { error: result.error ?? "Cannot draw under current constraints." },
      { status: 422 }
    );
  }

  const now = new Date().toISOString();
  const sealedAssignments = result.assignments.map((edge) => ({
    giverId: edge.giverId,
    sealedPayload: sealAssignment({ receiverId: edge.receiverId, version: 1 }),
    version: 1,
    updatedAt: now,
  }));

  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    status: "drawn",
    drawnAt: now,
    sealedAssignments,
    participants: curr.participants.map((p) =>
      p.status === "active" ? { ...p, assignmentVersion: 1 } : p
    ),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  return NextResponse.json(sanitizeForOrganizer(updated));
}
