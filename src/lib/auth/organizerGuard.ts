import { NextRequest, NextResponse } from "next/server";
import { verifyPin } from "@/lib/crypto/seal";
import type { Exchange } from "@/lib/types";
import { hasOrganizerUnlockCookie } from "./accessCookies";
import { getSessionUser } from "./jwt";
import {
  clearFailedAttempts,
  getClientKey,
  isRateLimited,
  recordFailedAttempt,
} from "./rateLimit";

export interface OrganizerGateInfo {
  kind: "accountRequired" | "wrongAccount" | "pinRequired" | "setupLockRequired";
  ownerUsername?: string;
  exchangeTitle: string;
  joinCode?: string;
}

/**
 * Checks organizer access strictly server-side (used by SSR page too).
 */
export async function checkOrganizerAccess(
  exchange: Exchange,
  req?: NextRequest
): Promise<OrganizerGateInfo | null> {
  if (exchange.ownerUserId) {
    const session = await getSessionUser(req);
    if (!session) {
      return {
        kind: "accountRequired",
        ownerUsername: exchange.ownerUsername || "host",
        exchangeTitle: exchange.title,
        joinCode: exchange.joinCode,
      };
    }
    if (session.userId !== exchange.ownerUserId) {
      return {
        kind: "wrongAccount",
        ownerUsername: exchange.ownerUsername || "host",
        exchangeTitle: exchange.title,
        joinCode: exchange.joinCode,
      };
    }
    return null;
  }

  if (exchange.organizerPinHash) {
    const unlockedByCookie = await hasOrganizerUnlockCookie(
      exchange.id,
      exchange.organizerPinHash,
      req
    );
    if (unlockedByCookie) return null;

    if (req) {
      const pinHeader = req.headers.get("x-organizer-pin")?.trim();
      if (pinHeader) {
        const key = getClientKey(req, `org:${exchange.id}`);
        if (isRateLimited(key)) {
          return {
            kind: "pinRequired",
            exchangeTitle: exchange.title,
            joinCode: exchange.joinCode,
          };
        }
        if (verifyPin(pinHeader, exchange.id, exchange.organizerPinHash)) {
          clearFailedAttempts(key);
          return null;
        }
        recordFailedAttempt(key);
      }
    }

    return {
      kind: "pinRequired",
      exchangeTitle: exchange.title,
      joinCode: exchange.joinCode,
    };
  }

  // Never allow bare URL access to an unprotected organizer workspace
  return {
    kind: "setupLockRequired",
    exchangeTitle: exchange.title,
    joinCode: exchange.joinCode,
  };
}

/**
 * Enforces organizer authentication/passcode on every /api/exchanges/[code]/* route.
 */
export async function authorizeOrganizerAccess(
  req: NextRequest,
  exchange: Exchange
): Promise<NextResponse | null> {
  const rateKey = getClientKey(req, `org:${exchange.id}`);
  if (exchange.organizerPinHash && req.headers.get("x-organizer-pin") && isRateLimited(rateKey)) {
    return NextResponse.json(
      {
        pinRequired: true,
        error: "Too many wrong passcodes. Please wait 5 minutes and try again.",
      },
      { status: 429 }
    );
  }

  const gate = await checkOrganizerAccess(exchange, req);
  if (!gate) return null;

  if (gate.kind === "accountRequired") {
    return NextResponse.json(
      {
        accountRequired: true,
        ownerUsername: gate.ownerUsername,
        exchangeTitle: gate.exchangeTitle,
        joinCode: gate.joinCode,
      },
      { status: 401 }
    );
  }
  if (gate.kind === "wrongAccount") {
    return NextResponse.json(
      {
        wrongAccount: true,
        ownerUsername: gate.ownerUsername,
        exchangeTitle: gate.exchangeTitle,
        joinCode: gate.joinCode,
      },
      { status: 403 }
    );
  }
  if (gate.kind === "pinRequired") {
    return NextResponse.json(
      {
        pinRequired: true,
        exchangeTitle: gate.exchangeTitle,
        joinCode: gate.joinCode,
        error: "Enter the host passcode to unlock this dashboard.",
      },
      { status: 401 }
    );
  }
  return NextResponse.json(
    {
      setupLockRequired: true,
      exchangeTitle: gate.exchangeTitle,
      joinCode: gate.joinCode,
      error: "Lock this host dashboard with a passcode or sign in before accessing it.",
    },
    { status: 401 }
  );
}
