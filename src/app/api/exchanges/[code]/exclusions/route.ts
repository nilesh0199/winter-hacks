import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { generateId } from "@/lib/crypto/seal";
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
      { error: "Exclusions cannot be changed after the draw is locked." },
      { status: 409 }
    );
  }

  const body = (await req.json()) as {
    giverId?: string;
    receiverId?: string;
    bidirectional?: boolean;
    reason?: string;
  };

  if (!body.giverId || !body.receiverId || body.giverId === body.receiverId) {
    return NextResponse.json(
      { error: "Select two distinct participants." },
      { status: 400 }
    );
  }

  const hasGiver = existing.participants.some((p) => p.id === body.giverId);
  const hasReceiver = existing.participants.some((p) => p.id === body.receiverId);
  if (!hasGiver || !hasReceiver) {
    return NextResponse.json(
      { error: "Invalid participant IDs." },
      { status: 400 }
    );
  }

  const updated = await storage.updateExchange(existing.id, (curr) => {
    const duplicate = curr.exclusions.some(
      (e) =>
        (e.giverId === body.giverId && e.receiverId === body.receiverId) ||
        (e.bidirectional &&
          e.giverId === body.receiverId &&
          e.receiverId === body.giverId)
    );
    if (duplicate) return curr;

    return {
      ...curr,
      exclusions: [
        ...curr.exclusions,
        {
          id: generateId("excl"),
          giverId: body.giverId!,
          receiverId: body.receiverId!,
          bidirectional: body.bidirectional !== false,
          reason: (body.reason ?? "").trim() || undefined,
        },
      ],
    };
  });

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
      { error: "Exclusions cannot be modified after the draw." },
      { status: 409 }
    );
  }

  const exclusionId = req.nextUrl.searchParams.get("exclusionId");
  if (!exclusionId) {
    return NextResponse.json(
      { error: "exclusionId query parameter is required." },
      { status: 400 }
    );
  }

  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    exclusions: curr.exclusions.filter((e) => e.id !== exclusionId),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }
  return NextResponse.json(sanitizeForOrganizer(updated));
}
