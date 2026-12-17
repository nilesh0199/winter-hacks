import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/jwt";
import { authorizeRevealAccess } from "@/lib/auth/revealGuard";
import { hashPin, unsealAssignment } from "@/lib/crypto/seal";
import { storage } from "@/lib/storage/fileStore";
import type { WishlistItem } from "@/lib/types";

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
    wishlist: WishlistItem[];
    deliveryAddress?: string;
    deliveryNotes?: string;
    assignmentVersion: number;
  } | null = null;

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
          wishlist: receiver.wishlist,
          deliveryAddress: receiver.deliveryAddress,
          deliveryNotes: receiver.deliveryNotes,
          assignmentVersion: version,
        };
      }
    }
  }

  return NextResponse.json({
    exchange: {
      id: exchange.id,
      title: exchange.title,
      description: exchange.description,
      budgetAmount: exchange.budgetAmount,
      currency: exchange.currency,
      shippingDeadline: exchange.shippingDeadline,
      exchangeDate: exchange.exchangeDate,
      exchangeTime: exchange.exchangeTime || "20:00",
      hostTimezone: exchange.hostTimezone || "Asia/Kolkata",
      status: exchange.status,
      organizerBlind: exchange.organizerBlind,
      activeCount: exchange.participants.filter((p) => p.status === "active")
        .length,
    },
    self: {
      id: self.id,
      name: self.name,
      city: self.city,
      timezone: self.timezone,
      status: self.status,
      hasPin: Boolean(self.pinHash),
      claimedUsername: self.claimedUsername ?? null,
      signedInUsername: session?.username ?? null,
      hasRevealed: self.hasRevealed,
      assignmentVersion: self.assignmentVersion,
      preferences: self.preferences ?? "",
      wishlist: self.wishlist,
      deliveryAddress: self.deliveryAddress ?? "",
      deliveryNotes: self.deliveryNotes ?? "",
    },
    match,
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
    city?: string;
    timezone?: string;
    preferences?: string;
    deliveryAddress?: string;
    deliveryNotes?: string;
    wishlist?: WishlistItem[];
  };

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

      return {
        ...p,
        hasRevealed: body.markRevealed ? true : p.hasRevealed,
        pinHash: nextPinHash,
        city: body.city !== undefined ? body.city.trim() || undefined : p.city,
        timezone:
          body.timezone !== undefined
            ? body.timezone.trim() || p.timezone
            : p.timezone,
        preferences:
          body.preferences !== undefined
            ? body.preferences.trim() || undefined
            : p.preferences,
        deliveryAddress:
          body.deliveryAddress !== undefined
            ? body.deliveryAddress.trim() || undefined
            : p.deliveryAddress,
        deliveryNotes:
          body.deliveryNotes !== undefined
            ? body.deliveryNotes.trim() || undefined
            : p.deliveryNotes,
        wishlist: Array.isArray(body.wishlist) ? body.wishlist : p.wishlist,
        updatedAt: now,
      };
    }),
  }));

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updatedSelf = updated.participants.find((p) => p.id === participantId)!;
  return NextResponse.json({
    ok: true,
    hasRevealed: updatedSelf.hasRevealed,
    hasPin: Boolean(updatedSelf.pinHash),
  });
}
