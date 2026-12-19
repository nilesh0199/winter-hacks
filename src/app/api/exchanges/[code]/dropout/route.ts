import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { generateId, sealAssignment, unsealAssignment } from "@/lib/crypto/seal";
import { repairMatchingAfterDropout } from "@/lib/matching/repair";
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
  if (existing.status !== "drawn") {
    return NextResponse.json(
      { error: "Draw has not been run yet. Remove participants directly instead." },
      { status: 409 }
    );
  }

  const body = (await req.json()) as { participantId?: string };
  const participantId = body.participantId;
  if (!participantId) {
    return NextResponse.json(
      { error: "participantId is required." },
      { status: 400 }
    );
  }

  const target = existing.participants.find((p) => p.id === participantId);
  if (!target || target.status !== "active") {
    return NextResponse.json(
      { error: "Active participant not found." },
      { status: 404 }
    );
  }

  // Unseal current edges strictly in server memory; never return them to organizer
  const previousEdges = new Map<string, string>();
  for (const sealed of existing.sealedAssignments) {
    const unsealed = unsealAssignment(sealed.sealedPayload);
    previousEdges.set(sealed.giverId, unsealed.receiverId);
  }

  const repair = repairMatchingAfterDropout(
    existing.participants,
    existing.exclusions,
    previousEdges,
    participantId,
    existing.minCycleLength
  );

  if (!repair.feasible || !repair.assignments || !repair.strategy) {
    return NextResponse.json(
      {
        error: repair.explanation,
        feasibility: repair.feasibility,
      },
      { status: 422 }
    );
  }

  const changedSet = new Set(repair.changedGiverIds);
  const now = new Date().toISOString();

  const updated = await storage.updateExchange(existing.id, (curr) => {
    const versionByGiver = new Map<string, number>();
    const updatedParticipants = curr.participants.map((p) => {
      if (p.id === participantId) {
        return { ...p, status: "dropped" as const, updatedAt: now };
      }
      if (changedSet.has(p.id)) {
        const nextVer = p.assignmentVersion + 1;
        versionByGiver.set(p.id, nextVer);
        return {
          ...p,
          assignmentVersion: nextVer,
          hasRevealed: false,
          updatedAt: now,
        };
      }
      versionByGiver.set(p.id, p.assignmentVersion);
      return p;
    });

    const newSealed = repair.assignments!.map((edge) => {
      const ver = versionByGiver.get(edge.giverId) ?? 1;
      if (!changedSet.has(edge.giverId)) {
        const prev = curr.sealedAssignments.find(
          (s) => s.giverId === edge.giverId
        );
        if (prev) return prev;
      }
      return {
        giverId: edge.giverId,
        sealedPayload: sealAssignment({
          receiverId: edge.receiverId,
          version: ver,
        }),
        version: ver,
        updatedAt: now,
      };
    });

    const event = {
      id: generateId("rep"),
      timestamp: now,
      droppedParticipantId: participantId,
      droppedParticipantName: target.name,
      changedCount: repair.changedGiverIds.length,
      unchangedCount: repair.unchangedGiverIds.length,
      strategy: repair.strategy!,
      summary: repair.explanation,
    };

    return {
      ...curr,
      participants: updatedParticipants,
      sealedAssignments: newSealed,
      repairHistory: [event, ...curr.repairHistory],
    };
  });

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  // Return sanitized organizer view + privacy-safe aggregate repair outcome (no giver names leaked)
  return NextResponse.json({
    exchange: sanitizeForOrganizer(updated),
    repair: {
      changedCount: repair.changedGiverIds.length,
      unchangedCount: repair.unchangedGiverIds.length,
      strategy: repair.strategy,
      explanation: repair.explanation,
    },
  });
}
