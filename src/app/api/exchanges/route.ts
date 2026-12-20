import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { attachOrganizerUnlockCookie } from "@/lib/auth/accessCookies";
import { getSessionUser } from "@/lib/auth/jwt";
import { getDefaultExchangeDates, validateExchangeDates } from "@/lib/currencies";
import { generateId, generateToken, hashPin } from "@/lib/crypto/seal";
import { pickRandomCodename } from "@/lib/festive";
import { sanitizeForOrganizer } from "@/lib/sanitize";
import { storage } from "@/lib/storage/fileStore";
import type { Exchange, Participant } from "@/lib/types";

function generateJoinCode(): string {
  const num = crypto.randomInt(1000, 9999);
  return `GIFT-${num}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      budgetAmount?: number;
      currency?: string;
      shippingDeadline?: string;
      exchangeDate?: string;
      exchangeTime?: string;
      hostTimezone?: string;
      minCycleLength?: 2 | 3;
      organizerPin?: string;
      includeHost?: boolean;
      participants?: Array<{
        name: string;
        city?: string;
        timezone?: string;
      }>;
    };

    const title = (body.title ?? "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Exchange title is required." },
        { status: 400 }
      );
    }

    const dateError = validateExchangeDates(
      body.shippingDeadline,
      body.exchangeDate
    );
    if (dateError) {
      return NextResponse.json({ error: dateError }, { status: 400 });
    }

    const now = new Date().toISOString();
    const initialParticipants: Participant[] = (body.participants ?? [])
      .map((p) => ({
        name: (p.name ?? "").trim(),
        city: (p.city ?? "").trim() || undefined,
        timezone: (p.timezone ?? "Asia/Kolkata").trim() || "Asia/Kolkata",
      }))
      .filter((p) => p.name.length > 0)
      .map((p) => ({
        id: generateId("part"),
        name: p.name,
        city: p.city,
        timezone: p.timezone,
        status: "active",
        revealToken: generateToken(16),
        hasRevealed: false,
        assignmentVersion: 0,
        wishlist: [],
        updatedAt: now,
      }));

    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json(
        {
          error:
            "Please sign in or create an account first so your exchange stays linked to your account and never gets lost.",
        },
        { status: 401 }
      );
    }

    const exchangeId = generateId("ex");
    const pinRaw = (body.organizerPin ?? "").trim();

    const defaults = getDefaultExchangeDates();
    const hostTz = (body.hostTimezone ?? "Asia/Kolkata").trim() || "Asia/Kolkata";
    const participantsWithHost: Participant[] = [...initialParticipants];
    if (body.includeHost) {
      const alreadyIncluded = participantsWithHost.some(
        (p) => p.userId === session.userId || p.claimedUsername === session.username
      );
      if (!alreadyIncluded) {
        const hostName = (session.displayName || session.username).trim();
        participantsWithHost.unshift({
          id: generateId("part"),
          name: hostName,
          timezone: hostTz,
          status: "active",
          revealToken: generateToken(16),
          userId: session.userId,
          claimedUsername: session.username,
          santaCodename: pickRandomCodename(),
          hasRevealed: false,
          assignmentVersion: 0,
          wishlist: [],
          updatedAt: now,
        });
      }
    }

    const organizerPinHash =
      pinRaw.length >= 4 ? hashPin(pinRaw, exchangeId) : undefined;
    const exchange: Exchange = {
      id: exchangeId,
      organizerCode: generateToken(12),
      ownerUserId: session?.userId,
      ownerUsername: session?.username,
      joinCode: generateJoinCode(),
      organizerPinHash,
      title,
      description: (body.description ?? "").trim() || undefined,
      budgetAmount:
        typeof body.budgetAmount === "number" && body.budgetAmount > 0
          ? body.budgetAmount
          : 1000,
      currency: (body.currency ?? "INR").toUpperCase(),
      shippingDeadline: body.shippingDeadline || defaults.shippingDeadline,
      exchangeDate: body.exchangeDate || defaults.exchangeDate,
      exchangeTime: (body.exchangeTime ?? "20:00").trim() || "20:00",
      hostTimezone: hostTz,
      minCycleLength: body.minCycleLength === 3 ? 3 : 2,
      organizerBlind: true,
      status: "draft",
      participants: participantsWithHost,
      exclusions: [],
      sealedAssignments: [],
      repairHistory: [],
      messages: [],
      cheers: [],
      revealNightOpen: false,
      createdAt: now,
    };

    await storage.saveExchange(exchange);
    const res = NextResponse.json(sanitizeForOrganizer(exchange), { status: 201 });
    if (organizerPinHash) {
      attachOrganizerUnlockCookie(res, req, exchange.id, organizerPinHash);
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create exchange" },
      { status: 500 }
    );
  }
}
