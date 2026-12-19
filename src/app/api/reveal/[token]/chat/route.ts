import { NextRequest, NextResponse } from "next/server";
import { authorizeRevealAccess } from "@/lib/auth/revealGuard";
import {
  deriveThreadKey,
  generateId,
  unsealAssignment,
} from "@/lib/crypto/seal";
import { QUICK_REACTIONS } from "@/lib/festive";
import { sendPrivacySafeEmail } from "@/lib/notifications/email";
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

  return {
    outgoingThreadKey,
    incomingThreadKey,
    currentRecipientId,
    currentSantaId,
  };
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

  const { outgoingThreadKey, incomingThreadKey, currentSantaId } =
    resolveParticipantThreads(exchange, participantId);
  const mySanta = currentSantaId
    ? exchange.participants.find((p) => p.id === currentSantaId)
    : null;

  const toRecipient = outgoingThreadKey
    ? exchange.messages
        .filter((m) => m.threadKey === outgoingThreadKey)
        .map((m) => ({
          id: m.id,
          fromMe: m.senderRole === "santa",
          body: m.body,
          reaction: m.reaction,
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
          reaction: m.reaction,
          createdAt: m.createdAt,
        }))
    : [];

  return NextResponse.json({
    toRecipient,
    fromSanta,
    santaCodename: mySanta?.santaCodename || "Pine Courier",
    myCodename: self.santaCodename || "Pine Courier",
  });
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

  const {
    outgoingThreadKey,
    incomingThreadKey,
    currentRecipientId,
    currentSantaId,
  } = resolveParticipantThreads(exchange, participantId);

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

  // Send privacy-safe email notification to the opposite party (never leaks real sender name/email)
  const targetId =
    senderRole === "santa" ? currentRecipientId : currentSantaId;
  const target = targetId
    ? exchange.participants.find((p) => p.id === targetId)
    : null;
  const senderCodename =
    senderRole === "santa"
      ? self.santaCodename || "Pine Courier"
      : self.name;

  const notification = await sendPrivacySafeEmail({
    to: target?.email,
    category: "chat",
    subject:
      senderRole === "santa"
        ? `${exchange.title}: New anonymous message from ${senderCodename}`
        : `${exchange.title}: Reply from your gift recipient`,
    text: `Hi ${target?.name || "there"},\n\nYou have a new message in Gift Chat for "${exchange.title}":\n"${text.slice(0, 140)}"\n\nOpen your Secret Santa portal to reply privately.`,
  });

  return NextResponse.json(
    {
      id: newMsg.id,
      fromMe: true,
      body: newMsg.body,
      createdAt: newMsg.createdAt,
      notification,
    },
    { status: 201 }
  );
}

export async function PATCH(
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

  const body = (await req.json()) as {
    messageId?: string;
    reaction?: string;
  };
  if (!body.messageId) {
    return NextResponse.json({ error: "messageId required." }, { status: 400 });
  }
  const allowed = QUICK_REACTIONS as readonly string[];
  const nextReaction =
    body.reaction && allowed.includes(body.reaction)
      ? body.reaction
      : undefined;

  const { outgoingThreadKey, incomingThreadKey } = resolveParticipantThreads(
    exchange,
    participantId
  );

  await storage.updateExchange(exchange.id, (curr) => ({
    ...curr,
    messages: curr.messages.map((m) => {
      if (m.id !== body.messageId) return m;
      if (m.threadKey !== outgoingThreadKey && m.threadKey !== incomingThreadKey) {
        return m;
      }
      return { ...m, reaction: nextReaction };
    }),
  }));

  return NextResponse.json({ ok: true, reaction: nextReaction ?? null });
}
