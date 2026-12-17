import { NextRequest, NextResponse } from "next/server";
import { authorizeRevealAccess } from "@/lib/auth/revealGuard";
import {
  deriveThreadKey,
  generateId,
  unsealAssignment,
} from "@/lib/crypto/seal";
import { storage } from "@/lib/storage/fileStore";
import type { Exchange } from "@/lib/types";

function resolveParticipantThreads(exchange: Exchange, participantId: string) {
  let currentRecipientId: string | null = null;
  let currentSantaId: string | null = null;

  for (const sealed of exchange.sealedAssignments) {
    const { receiverId } = unsealAssignment(sealed.sealedPayload);
    if (sealed.giverId === participantId) {
      currentRecipientId = receiverId;
    }
    if (receiverId === participantId) {
      currentSantaId = sealed.giverId;
    }
  }

  const outgoingThreadKey = currentRecipientId
    ? deriveThreadKey(exchange.id, participantId, currentRecipientId)
    : null;
  const incomingThreadKey = currentSantaId
    ? deriveThreadKey(exchange.id, currentSantaId, participantId)
    : null;

  return { outgoingThreadKey, incomingThreadKey };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }
  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId)!;
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;

  if (exchange.status !== "drawn" || self.status !== "active") {
    return NextResponse.json({
      toRecipient: [],
      fromSanta: [],
    });
  }

  const { outgoingThreadKey, incomingThreadKey } = resolveParticipantThreads(
    exchange,
    participantId
  );

  const toRecipient = outgoingThreadKey
    ? exchange.messages
        .filter((m) => m.threadKey === outgoingThreadKey)
        .map((m) => ({
          id: m.id,
          fromMe: m.senderRole === "santa",
          body: m.body,
          createdAt: m.createdAt,
        }))
    : [];

  const fromSanta = incomingThreadKey
    ? exchange.messages
        .filter((m) => m.threadKey === incomingThreadKey)
        .map((m) => ({
          id: m.id,
          fromMe: m.senderRole === "recipient",
          body: m.body,
          createdAt: m.createdAt,
        }))
    : [];

  return NextResponse.json({ toRecipient, fromSanta });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }
  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId)!;
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;

  if (exchange.status !== "drawn" || self.status !== "active") {
    return NextResponse.json(
      { error: "Anonymous gift chat unlocks after the draw." },
      { status: 409 }
    );
  }

  const body = (await req.json()) as {
    channel?: "toRecipient" | "fromSanta";
    message?: string;
  };

  const text = (body.message ?? "").trim();
  if (!text) {
    return NextResponse.json(
      { error: "Message cannot be empty." },
      { status: 400 }
    );
  }

  const { outgoingThreadKey, incomingThreadKey } = resolveParticipantThreads(
    exchange,
    participantId
  );

  const threadKey =
    body.channel === "fromSanta" ? incomingThreadKey : outgoingThreadKey;
  const senderRole = body.channel === "fromSanta" ? "recipient" : "santa";

  if (!threadKey) {
    return NextResponse.json(
      { error: "Chat thread unavailable for this assignment." },
      { status: 409 }
    );
  }

  const newMsg = {
    id: generateId("msg"),
    threadKey,
    senderRole: senderRole as "santa" | "recipient",
    body: text,
    createdAt: new Date().toISOString(),
  };

  await storage.updateExchange(exchange.id, (curr) => ({
    ...curr,
    messages: [...curr.messages, newMsg],
  }));

  return NextResponse.json(
    {
      id: newMsg.id,
      fromMe: true,
      body: newMsg.body,
      createdAt: newMsg.createdAt,
    },
    { status: 201 }
  );
}
