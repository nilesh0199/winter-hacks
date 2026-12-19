import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { generateId } from "@/lib/crypto/seal";
import { sendPrivacySafeEmail } from "@/lib/notifications/email";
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

  const body = (await req.json()) as {
    message?: string;
    fromLabel?: string;
  };
  const message = (body.message ?? "").trim().slice(0, 180);
  if (!message) {
    return NextResponse.json(
      { error: "Cheer message cannot be empty." },
      { status: 400 }
    );
  }

  const cheer = {
    id: generateId("chr"),
    message,
    fromLabel: (body.fromLabel ?? "").trim().slice(0, 40) || "Host",
    createdAt: new Date().toISOString(),
  };

  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    cheers: [cheer, ...(curr.cheers ?? [])].slice(0, 10),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  const recipients = updated.participants.filter(
    (p) => p.status === "active" && p.email
  );
  const results = await Promise.allSettled(
    recipients.map((p) =>
      sendPrivacySafeEmail({
        to: p.email,
        category: "cheer",
        subject: `${updated.title}: Note from your host`,
        text: `Hi ${p.name},\n\n"${message}"\n\nOpen your Secret Santa portal to check the latest update!`,
      })
    )
  );
  const emailedCount = results.filter((r) => r.status === "fulfilled").length;

  return NextResponse.json({
    exchange: sanitizeForOrganizer(updated),
    cheer,
    emailedCount,
  });
}
