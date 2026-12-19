import { NextRequest, NextResponse } from "next/server";
import {
  attachOrganizerUnlockCookie,
  attachRevealUnlockCookie,
} from "@/lib/auth/accessCookies";
import { getSessionUser } from "@/lib/auth/jwt";
import {
  clearFailedAttempts,
  getClientKey,
  isRateLimited,
  recordFailedAttempt,
} from "@/lib/auth/rateLimit";
import { verifyPin } from "@/lib/crypto/seal";
import { storage } from "@/lib/storage/fileStore";

function extractSlug(raw: string): { kind?: "join" | "path"; slug: string } {
  const trimmed = raw.trim().replace(/[.,;!?)\]]+$/, "");
  const joinMatch = trimmed.match(/(?:^|\/)join\/([A-Za-z0-9_-]+)/i);
  if (joinMatch) return { kind: "join", slug: joinMatch[1] };
  const routeMatch = trimmed.match(/(?:^|\/)(?:e|r)\/([A-Za-z0-9_-]+)/);
  if (routeMatch) return { kind: "path", slug: routeMatch[1] };
  return { slug: trimmed };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      mode?: "link" | "organizer" | "participant";
      codeOrUrl?: string;
      joinCode?: string;
      organizerPin?: string;
      participantName?: string;
      participantPin?: string;
    };

    if (body.mode === "link") {
      const { kind, slug } = extractSlug(body.codeOrUrl ?? "");
      if (!slug) {
        return NextResponse.json(
          { error: "Paste an invite link, Group Code, organizer link, or token." },
          { status: 400 }
        );
      }

      if (kind !== "join") {
        const orgEx = await storage.getExchangeByOrganizerCode(slug);
        if (orgEx) {
          return NextResponse.json({
            redirectTo: `/e/${orgEx.organizerCode}`,
            role: "organizer",
            title: orgEx.title,
          });
        }

        const partFound = await storage.getExchangeByRevealToken(slug);
        if (partFound) {
          return NextResponse.json({
            redirectTo: `/r/${slug}`,
            role: "participant",
            title: partFound.exchange.title,
          });
        }
      }

      const joinEx = await storage.getExchangeByJoinCode(slug.toUpperCase());
      if (joinEx) {
        return NextResponse.json({
          redirectTo: `/join/${joinEx.joinCode}`,
          role: "participant",
          title: joinEx.title,
        });
      }

      return NextResponse.json(
        {
          error:
            "Could not find an exchange or portal matching that link or code. Check the URL or try Group Code + Name instead.",
        },
        { status: 404 }
      );
    }

    const joinCode = (body.joinCode ?? "").trim().toUpperCase();
    if (!joinCode) {
      return NextResponse.json(
        { error: "Enter your Group Code (e.g. GIFT-4821)." },
        { status: 400 }
      );
    }

    const exchange = await storage.getExchangeByJoinCode(joinCode);
    if (!exchange) {
      return NextResponse.json(
        { error: `No exchange found for Group Code "${joinCode}".` },
        { status: 404 }
      );
    }

    if (body.mode === "organizer") {
      if (exchange.ownerUserId) {
        const session = await getSessionUser(req);
        if (!session || session.userId !== exchange.ownerUserId) {
          return NextResponse.json(
            {
              error: `This dashboard is locked to @${exchange.ownerUsername || "the host"}. Sign in first.`,
            },
            { status: 403 }
          );
        }
        return NextResponse.json({
          redirectTo: `/e/${exchange.organizerCode}`,
          role: "organizer",
          title: exchange.title,
        });
      }
      if (!exchange.organizerPinHash) {
        return NextResponse.json(
          {
            error:
              "This exchange does not have a host passcode set. Use your saved organizer link to set one and lock it.",
          },
          { status: 403 }
        );
      }
      const rateKey = getClientKey(req, `org:${exchange.id}`);
      if (isRateLimited(rateKey)) {
        return NextResponse.json(
          { error: "Too many wrong passcodes. Wait 5 minutes and try again." },
          { status: 429 }
        );
      }
      const pin = (body.organizerPin ?? "").trim();
      if (!pin || !verifyPin(pin, exchange.id, exchange.organizerPinHash)) {
        recordFailedAttempt(rateKey);
        return NextResponse.json(
          { error: "Incorrect organizer recovery passcode." },
          { status: 401 }
        );
      }
      clearFailedAttempts(rateKey);
      const res = NextResponse.json({
        redirectTo: `/e/${exchange.organizerCode}`,
        role: "organizer",
        title: exchange.title,
      });
      attachOrganizerUnlockCookie(res, req, exchange.id, exchange.organizerPinHash);
      return res;
    }

    // Participant fallback login by Group Code + Name (+ strict PIN/account check)
    const nameQuery = (body.participantName ?? "").trim().toLowerCase();
    if (!nameQuery) {
      return NextResponse.json(
        { error: "Enter your name as listed in the exchange." },
        { status: 400 }
      );
    }

    const participant = exchange.participants.find(
      (p) => p.name.trim().toLowerCase() === nameQuery
    );
    if (!participant) {
      return NextResponse.json(
        {
          error: `No participant named "${body.participantName?.trim()}" in "${exchange.title}".`,
        },
        { status: 404 }
      );
    }

    if (participant.userId) {
      const session = await getSessionUser(req);
      if (!session || session.userId !== participant.userId) {
        return NextResponse.json(
          {
            error: `This portal is locked to @${participant.claimedUsername || "its owner"}. Sign in to that account first.`,
          },
          { status: 403 }
        );
      }
    } else if (participant.pinHash) {
      const rateKey = getClientKey(req, `rev:${participant.id}`);
      if (isRateLimited(rateKey)) {
        return NextResponse.json(
          {
            pinRequired: true,
            error: "Too many wrong PINs. Wait 5 minutes or ask your host to clear it.",
          },
          { status: 429 }
        );
      }
      const pin = (body.participantPin ?? "").trim();
      if (!pin) {
        return NextResponse.json(
          {
            pinRequired: true,
            error: "This portal is PIN-protected. Enter your 4-digit PIN.",
          },
          { status: 401 }
        );
      }
      if (!verifyPin(pin, participant.id, participant.pinHash)) {
        recordFailedAttempt(rateKey);
        return NextResponse.json(
          { pinRequired: true, error: "Incorrect personal PIN." },
          { status: 401 }
        );
      }
      clearFailedAttempts(rateKey);
      const res = NextResponse.json({
        redirectTo: `/r/${participant.revealToken}`,
        role: "participant",
        title: exchange.title,
      });
      attachRevealUnlockCookie(res, req, participant.id, participant.pinHash);
      return res;
    } else {
      return NextResponse.json(
        {
          error:
            "This portal isn't locked yet. Open it through the invite link and set a 4-digit PIN first.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      redirectTo: `/r/${participant.revealToken}`,
      role: "participant",
      title: exchange.title,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not process sign-in request." },
      { status: 500 }
    );
  }
}
