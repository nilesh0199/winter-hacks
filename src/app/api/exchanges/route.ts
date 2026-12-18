import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getSessionUser } from "@/lib/auth/jwt";
import { validateExchangeDates } from "@/lib/currencies";
import { generateId, generateToken, hashPin } from "@/lib/crypto/seal";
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

    const exchangeId = generateId("ex");
    const pinRaw = (body.organizerPin ?? "").trim();
    const session = await getSessionUser(req);

    const exchange: Exchange = {
      id: exchangeId,
      organizerCode: generateToken(12),
      ownerUserId: session?.userId,
      ownerUsername: session?.username,
      joinCode: generateJoinCode(),
      organizerPinHash:
        pinRaw.length >= 4 ? hashPin(pinRaw, exchangeId) : undefined,
      title,
      description: (body.description ?? "").trim() || undefined,
      budgetAmount:
        typeof body.budgetAmount === "number" && body.budgetAmount > 0
          ? body.budgetAmount
          : 1000,
      currency: (body.currency ?? "INR").toUpperCase(),
      shippingDeadline: body.shippingDeadline || "",
      exchangeDate: body.exchangeDate || "",
      exchangeTime: (body.exchangeTime ?? "20:00").trim() || "20:00",
      hostTimezone: (body.hostTimezone ?? "Asia/Kolkata").trim() || "Asia/Kolkata",
      minCycleLength: body.minCycleLength === 3 ? 3 : 2,
      organizerBlind: true,
      status: "draft",
      participants: initialParticipants,
      exclusions: [],
      sealedAssignments: [],
      repairHistory: [],
      messages: [],
      createdAt: now,
    };

    await storage.saveExchange(exchange);
    return NextResponse.json(sanitizeForOrganizer(exchange), { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create exchange" },
      { status: 500 }
    );
  }
}
