import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/jwt";
import { authorizeRevealAccess } from "@/lib/auth/revealGuard";
import { hashPin, unsealAssignment } from "@/lib/crypto/seal";
import {
  getGiftJourneyMeta,
  type GiftJourneyStep,
  pickRandomCodename,
} from "@/lib/festive";
import { sendPrivacySafeEmail } from "@/lib/notifications/email";
import { storage } from "@/lib/storage/fileStore";
import type { Exchange, WishlistItem } from "@/lib/types";

const VALID_STEPS = new Set<GiftJourneyStep>([
  "picked",
  "ordered",
  "wrapped",
  "dispatched",
]);

function resolveIncomingSanta(exchange: Exchange, participantId: string) {
  for (const sealed of exchange.sealedAssignments) {
    try {
      const { receiverId } = unsealAssignment(sealed.sealedPayload);
      if (receiverId === participantId) {
        return exchange.participants.find((p) => p.id === sealed.giverId) ?? null;
      }
    } catch {
      // Skip invalid payload
    }
  }
  return null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid reveal link." }, { status: 404 });
  }

  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId)!;
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;
  const session = await getSessionUser(req);

  let match: {
    name: string;
    city?: string;
    timezone: string;
    preferences?: string;
    vibeQuiz?: Record<string, string>;
    wishlist: WishlistItem[];
    deliveryAddress?: string;
    deliveryNotes?: string;
    assignmentVersion: number;
  } | null = null;

  let incomingGiftStatus: {
    status: GiftJourneyStep | null;
    note?: string;
    updatedAt?: string;
    santaCodename: string;
  } | null = null;

  let revealedSantaName: string | null = null;

  if (exchange.status === "drawn" && self.status === "active") {
    const sealed = exchange.sealedAssignments.find(
      (s) => s.giverId === self.id
    );
    if (sealed) {
      const { receiverId, version } = unsealAssignment(sealed.sealedPayload);
      const receiver = exchange.participants.find((p) => p.id === receiverId);
      if (receiver) {
        match = {
          name: receiver.name,
          city: receiver.city,
          timezone: receiver.timezone,
          preferences: receiver.preferences,
          vibeQuiz: receiver.vibeQuiz,
          wishlist: receiver.wishlist,
          deliveryAddress: receiver.deliveryAddress,
          deliveryNotes: receiver.deliveryNotes,
          assignmentVersion: version,
        };
      }
    }

    const mySanta = resolveIncomingSanta(exchange, self.id);
    if (mySanta) {
      incomingGiftStatus = {
        status: mySanta.giftStatus ?? null,
        note: mySanta.giftNote,
        updatedAt: mySanta.giftStatusUpdatedAt,
        santaCodename: mySanta.santaCodename || "Pine Courier",
      };
      if (exchange.revealNightOpen) {
        revealedSantaName = mySanta.name;
      }
    }
  }

  const guessCandidates = exchange.participants
    .filter((p) => p.status === "active" && p.id !== self.id)
    .map((p) => ({ id: p.id, name: p.name }));

  return NextResponse.json({
    exchange: {
      id: exchange.id,
      title: exchange.title,
      description: exchange.description,
      joinCode: exchange.joinCode || exchange.id.slice(-6).toUpperCase(),
      budgetAmount: exchange.budgetAmount,
      currency: exchange.currency,
      shippingDeadline: exchange.shippingDeadline,
      exchangeDate: exchange.exchangeDate,
      exchangeTime: exchange.exchangeTime || "20:00",
      hostTimezone: exchange.hostTimezone || "Asia/Kolkata",
      status: exchange.status,
      organizerBlind: exchange.organizerBlind,
      revealNightOpen: Boolean(exchange.revealNightOpen),
      cheers: (exchange.cheers ?? []).slice(0, 5),
      activeCount: exchange.participants.filter((p) => p.status === "active")
        .length,
    },
    self: {
      id: self.id,
      name: self.name,
      email: self.email ?? "",
      city: self.city,
      timezone: self.timezone,
      status: self.status,
      hasPin: Boolean(self.pinHash),
      claimedUsername: self.claimedUsername ?? null,
      signedInUsername: session?.username ?? null,
      hasRevealed: self.hasRevealed,
      assignmentVersion: self.assignmentVersion,
      preferences: self.preferences ?? "",
      vibeQuiz: self.vibeQuiz ?? {},
      wishlist: self.wishlist,
      deliveryAddress: self.deliveryAddress ?? "",
      deliveryNotes: self.deliveryNotes ?? "",
      giftStatus: self.giftStatus ?? null,
      giftNote: self.giftNote ?? "",
      santaCodename: self.santaCodename || "Pine Courier",
      santaGuessParticipantId: self.santaGuessParticipantId ?? null,
    },
    match,
    incomingGiftStatus,
    guessCandidates,
    revealedSantaName,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid reveal link." }, { status: 404 });
  }

  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId)!;
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;

  const body = (await req.json()) as {
    markRevealed?: boolean;
    setPin?: string;
    clearPin?: boolean;
    email?: string;
    city?: string;
    timezone?: string;
    preferences?: string;
    vibeQuiz?: Record<string, string>;
    deliveryAddress?: string;
    deliveryNotes?: string;
    wishlist?: WishlistItem[];
    giftStatus?: GiftJourneyStep | null;
    giftNote?: string;
    santaCodename?: string;
    santaGuessParticipantId?: string | null;
  };

  const prevGiftStatus = self.giftStatus;
  const nextGiftStatus =
    body.giftStatus === null
      ? undefined
      : body.giftStatus && VALID_STEPS.has(body.giftStatus)
        ? body.giftStatus
        : undefined;

  const now = new Date().toISOString();
  const updated = await storage.updateExchange(exchange.id, (curr) => ({
    ...curr,
    participants: curr.participants.map((p) => {
      if (p.id !== participantId) return p;
      let nextPinHash = p.pinHash;
      if (body.clearPin) {
        nextPinHash = undefined;
      } else if (body.setPin && body.setPin.trim().length >= 4) {
        nextPinHash = hashPin(body.setPin.trim(), p.id);
      }

      const giftStatusProvided = body.giftStatus !== undefined;

      return {
        ...p,
        hasRevealed: body.markRevealed ? true : p.hasRevealed,
        pinHash: nextPinHash,
        email:
          body.email !== undefined ? body.email.trim() || undefined : p.email,
        city: body.city !== undefined ? body.city.trim() || undefined : p.city,
        timezone:
          body.timezone !== undefined
            ? body.timezone.trim() || p.timezone
            : p.timezone,
        preferences:
          body.preferences !== undefined
            ? body.preferences.trim() || undefined
            : p.preferences,
        vibeQuiz:
          body.vibeQuiz && typeof body.vibeQuiz === "object"
            ? body.vibeQuiz
            : p.vibeQuiz,
        deliveryAddress:
          body.deliveryAddress !== undefined
            ? body.deliveryAddress.trim() || undefined
            : p.deliveryAddress,
        deliveryNotes:
          body.deliveryNotes !== undefined
            ? body.deliveryNotes.trim() || undefined
            : p.deliveryNotes,
        wishlist: Array.isArray(body.wishlist) ? body.wishlist : p.wishlist,
        giftStatus: giftStatusProvided ? nextGiftStatus : p.giftStatus,
        giftNote:
          body.giftNote !== undefined
            ? body.giftNote.trim().slice(0, 140) || undefined
            : p.giftNote,
        giftStatusUpdatedAt: giftStatusProvided ? now : p.giftStatusUpdatedAt,
        santaCodename:
          body.santaCodename !== undefined
            ? body.santaCodename.trim().slice(0, 32) || pickRandomCodename()
            : p.santaCodename,
        santaGuessParticipantId:
          body.santaGuessParticipantId === null
            ? undefined
            : typeof body.santaGuessParticipantId === "string"
              ? body.santaGuessParticipantId
              : p.santaGuessParticipantId,
        updatedAt: now,
      };
    }),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Notify recipient anonymously via email when Santa updates Gift Journey status
  if (
    body.giftStatus &&
    body.giftStatus !== prevGiftStatus &&
    VALID_STEPS.has(body.giftStatus) &&
    updated.status === "drawn"
  ) {
    const sealed = updated.sealedAssignments.find((s) => s.giverId === self.id);
    if (sealed) {
      try {
        const { receiverId } = unsealAssignment(sealed.sealedPayload);
        const recipient = updated.participants.find((p) => p.id === receiverId);
        const meta = getGiftJourneyMeta(body.giftStatus);
        if (recipient?.email && meta) {
          const codename =
            (body.santaCodename ?? self.santaCodename) || "Your Secret Santa";
          await sendPrivacySafeEmail({
            to: recipient.email,
            category: "gift-status",
            subject: `${updated.title}: Gift update from ${codename}`,
            text: `Hi ${recipient.name},\n\n${meta.recipientMessage}\n${
              body.giftNote ? `Note: "${body.giftNote.trim()}"\n` : ""
            }\nOpen your Secret Santa portal to check the Gift Journey stamp trail!`,
          });
        }
      } catch {
        // Never fail PATCH on notification error
      }
    }
  }

  const updatedSelf = updated.participants.find((p) => p.id === participantId)!;
  return NextResponse.json({
    ok: true,
    hasRevealed: updatedSelf.hasRevealed,
    hasPin: Boolean(updatedSelf.pinHash),
    giftStatus: updatedSelf.giftStatus ?? null,
    santaCodename: updatedSelf.santaCodename ?? "Pine Courier",
    santaGuessParticipantId: updatedSelf.santaGuessParticipantId ?? null,
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }

  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId);
  if (!self) {
    return NextResponse.json({ error: "Participant not found." }, { status: 404 });
  }
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;

  if (exchange.status === "drawn") {
    return NextResponse.json(
      {
        error:
          "The draw is already sealed. Ask your organizer to remove you using Dropout Repair so everyone else gets re-matched safely.",
      },
      { status: 409 }
    );
  }

  const updated = await storage.updateExchange(exchange.id, (curr) => ({
    ...curr,
    participants: curr.participants.filter((p) => p.id !== participantId),
    exclusions: curr.exclusions.filter(
      (e) => e.giverId !== participantId && e.receiverId !== participantId
    ),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, leftExchangeTitle: exchange.title });
}
