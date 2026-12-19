import { NextRequest, NextResponse } from "next/server";
import { attachRevealUnlockCookie } from "@/lib/auth/accessCookies";
import { getSessionUser } from "@/lib/auth/jwt";
import {
  clearFailedAttempts,
  getClientKey,
  isRateLimited,
  recordFailedAttempt,
} from "@/lib/auth/rateLimit";
import { generateId, generateToken, hashPin, verifyPin } from "@/lib/crypto/seal";
import { pickRandomCodename } from "@/lib/festive";
import { storage } from "@/lib/storage/fileStore";

function normalizeJoinCode(raw: string): string {
  return decodeURIComponent(raw).trim().toUpperCase();
}

/**
 * Public non-sensitive invite preview for /join/[joinCode].
 * Never exposes participant names, reveal tokens, wishlists, or assignments.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ joinCode: string }> }
) {
  const { joinCode: rawCode } = await context.params;
  const joinCode = normalizeJoinCode(rawCode);
  const exchange = await storage.getExchangeByJoinCode(joinCode);
  if (!exchange) {
    return NextResponse.json(
      { error: "Invite link not found or invalid Group Code." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    id: exchange.id,
    title: exchange.title,
    description: exchange.description,
    joinCode: exchange.joinCode,
    budgetAmount: exchange.budgetAmount,
    currency: exchange.currency,
    shippingDeadline: exchange.shippingDeadline,
    exchangeDate: exchange.exchangeDate,
    exchangeTime: exchange.exchangeTime || "20:00",
    hostTimezone: exchange.hostTimezone || "Asia/Kolkata",
    status: exchange.status,
    minCycleLength: exchange.minCycleLength,
    activeCount: exchange.participants.filter((p) => p.status === "active")
      .length,
  });
}

/**
 * Joins a draft exchange by name (creating a private portal) OR opens an existing
 * participant's portal while respecting PIN / account locks.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ joinCode: string }> }
) {
  try {
    const { joinCode: rawCode } = await context.params;
    const joinCode = normalizeJoinCode(rawCode);
    const exchange = await storage.getExchangeByJoinCode(joinCode);
    if (!exchange) {
      return NextResponse.json(
        { error: "Invite link not found or invalid Group Code." },
        { status: 404 }
      );
    }

    const body = (await req.json()) as {
      name?: string;
      email?: string;
      city?: string;
      timezone?: string;
      pin?: string;
      wishlistTitle?: string;
      vibeQuiz?: Record<string, string>;
    };

    const name = (body.name ?? "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "Please enter your name." },
        { status: 400 }
      );
    }

    const existing = exchange.participants.find(
      (p) => p.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      if (existing.userId) {
        const session = await getSessionUser(req);
        if (!session) {
          return NextResponse.json(
            {
              accountRequired: true,
              claimedUsername: existing.claimedUsername || "its owner",
              error: `This portal is locked to @${existing.claimedUsername || "its owner"}. Sign in to open it.`,
            },
            { status: 401 }
          );
        }
        if (session.userId !== existing.userId) {
          return NextResponse.json(
            {
              wrongAccount: true,
              claimedUsername: existing.claimedUsername || "another user",
              error: `Signed in as @${session.username}, but "${existing.name}" is locked to @${existing.claimedUsername || "another account"}.`,
            },
            { status: 403 }
          );
        }
      } else if (existing.pinHash) {
        const rateKey = getClientKey(req, `rev:${existing.id}`);
        const pin = (body.pin ?? "").trim();
        if (!pin) {
          return NextResponse.json(
            {
              pinRequired: true,
              error: `"${existing.name}" has a personal PIN. Enter your PIN to open your portal.`,
            },
            { status: 401 }
          );
        }
        if (isRateLimited(rateKey)) {
          return NextResponse.json(
            {
              pinRequired: true,
              error: "Too many wrong PINs. Wait 5 minutes or ask your host to clear it.",
            },
            { status: 429 }
          );
        }
        if (!verifyPin(pin, existing.id, existing.pinHash)) {
          recordFailedAttempt(rateKey);
          return NextResponse.json(
            {
              pinRequired: true,
              error: "Incorrect personal PIN.",
            },
            { status: 401 }
          );
        }
        clearFailedAttempts(rateKey);
        const res = NextResponse.json({
          mode: "opened",
          redirectTo: `/r/${existing.revealToken}`,
          title: exchange.title,
          joinCode: exchange.joinCode,
          participantName: existing.name,
        });
        attachRevealUnlockCookie(res, req, existing.id, existing.pinHash);
        return res;
      } else {
        // Strict security: ALWAYS require setting a 4-digit PIN (or signed-in account) before opening an unlocked slot
        const session = await getSessionUser(req);
        if (!session) {
          const pin = (body.pin ?? "").trim();
          if (!pin) {
            return NextResponse.json(
              {
                setPinRequired: true,
                error:
                  "Set a quick 4-digit PIN so nobody else can open your private portal.",
              },
              { status: 401 }
            );
          }
          if (pin.length < 4) {
            return NextResponse.json(
              {
                setPinRequired: true,
                error: "Please choose a PIN with at least 4 digits.",
              },
              { status: 400 }
            );
          }

          const now = new Date().toISOString();
          const newHash = hashPin(pin, existing.id);
          await storage.updateExchange(exchange.id, (curr) => ({
            ...curr,
            participants: curr.participants.map((p) =>
              p.id === existing.id && !p.pinHash && !p.userId
                ? { ...p, pinHash: newHash, updatedAt: now }
                : p
            ),
          }));
          const res = NextResponse.json({
            mode: "opened",
            redirectTo: `/r/${existing.revealToken}`,
            title: exchange.title,
            joinCode: exchange.joinCode,
            participantName: existing.name,
          });
          attachRevealUnlockCookie(res, req, existing.id, newHash);
          return res;
        }
        // Signed in user auto-claims unlocked slot
        await storage.updateExchange(exchange.id, (curr) => ({
          ...curr,
          participants: curr.participants.map((p) =>
            p.id === existing.id && !p.pinHash && !p.userId
              ? {
                  ...p,
                  userId: session.userId,
                  claimedUsername: session.username,
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        }));
      }

      return NextResponse.json({
        mode: "opened",
        redirectTo: `/r/${existing.revealToken}`,
        title: exchange.title,
        joinCode: exchange.joinCode,
        participantName: existing.name,
      });
    }

    if (exchange.status !== "draft") {
      return NextResponse.json(
        {
          error: `This draw is already sealed, and "${name}" wasn't found. Double-check the spelling of your name or ask your host.`,
        },
        { status: 409 }
      );
    }

    const session = await getSessionUser(req);
    const now = new Date().toISOString();
    const revealToken = generateToken(16);
    const partId = generateId("part");
    const rawJoinPin = (body.pin ?? "").trim();

    if (!session && rawJoinPin.length < 4) {
      return NextResponse.json(
        {
          setPinRequired: true,
          error:
            "Choose a quick 4-digit PIN (or sign in) so nobody else can open your link.",
        },
        { status: 400 }
      );
    }

    const emailClean = (body.email ?? "").trim() || undefined;
    const wishClean = (body.wishlistTitle ?? "").trim();
    const vibeClean =
      body.vibeQuiz && typeof body.vibeQuiz === "object"
        ? body.vibeQuiz
        : undefined;
    const pinHash = rawJoinPin.length >= 4 ? hashPin(rawJoinPin, partId) : undefined;
    const newParticipant = {
      id: partId,
      name,
      email: emailClean,
      city: (body.city ?? "").trim() || undefined,
      timezone: (body.timezone ?? "Asia/Kolkata").trim() || "Asia/Kolkata",
      status: "active" as const,
      revealToken,
      userId: session?.userId,
      claimedUsername: session?.username,
      pinHash,
      hasRevealed: false,
      assignmentVersion: 0,
      wishlist: wishClean
        ? [{ id: generateId("wish"), title: wishClean }]
        : [],
      vibeQuiz: vibeClean,
      santaCodename: pickRandomCodename(),
      updatedAt: now,
    };

    const updated = await storage.updateExchange(exchange.id, (curr) => {
      const dupe = curr.participants.find(
        (p) => p.name.trim().toLowerCase() === name.toLowerCase()
      );
      if (dupe || curr.status !== "draft") return curr;
      return {
        ...curr,
        participants: [...curr.participants, newParticipant],
      };
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Could not join exchange." },
        { status: 500 }
      );
    }

    const resolved =
      updated.participants.find(
        (p) => p.name.trim().toLowerCase() === name.toLowerCase()
      ) ?? newParticipant;

    if (resolved.id !== newParticipant.id) {
      return NextResponse.json(
        {
          error: `"${name}" is already in this room. Enter your exact PIN or sign in to open it.`,
        },
        { status: 409 }
      );
    }

    const res = NextResponse.json(
      {
        mode: "joined",
        redirectTo: `/r/${resolved.revealToken}`,
        title: updated.title,
        joinCode: updated.joinCode,
        participantName: resolved.name,
      },
      { status: 201 }
    );
    if (pinHash) {
      attachRevealUnlockCookie(res, req, resolved.id, pinHash);
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Could not process group invite." },
      { status: 500 }
    );
  }
}
