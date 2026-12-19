import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCognitoAuthCode,
  getCognitoConfig,
} from "@/lib/auth/cognito";
import {
  attachSessionCookie,
  signSessionJwt,
  verifyCognitoIdToken,
} from "@/lib/auth/jwt";
import { generateId } from "@/lib/crypto/seal";
import { storage } from "@/lib/storage/fileStore";
import type { UserAccount } from "@/lib/types";

function getOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

function deriveHandle(name?: string, email?: string): string {
  const base = (name || email?.split("@")[0] || "santa")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, 16);
  return base.length >= 3 ? base : `user_${base}`;
}

export async function GET(req: NextRequest) {
  const config = getCognitoConfig();
  const origin = getOrigin(req);
  const returnTo = req.cookies.get("sss_cognito_return")?.value || "/account";
  const safeReturnTo =
    returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : "/account";

  const redirectError = (reason: string) => {
    const dest = new URL(safeReturnTo, origin);
    dest.searchParams.set("authError", reason);
    const res = NextResponse.redirect(dest);
    res.cookies.delete("sss_cognito_state");
    res.cookies.delete("sss_cognito_verifier");
    res.cookies.delete("sss_cognito_return");
    return res;
  };

  if (!config) return redirectError("cognito_not_configured");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const expectedState = req.cookies.get("sss_cognito_state")?.value;
  const verifier = req.cookies.get("sss_cognito_verifier")?.value;

  if (!code || !state || !expectedState || state !== expectedState || !verifier) {
    return redirectError("cognito_state_mismatch");
  }

  const redirectUri = `${origin}/api/auth/cognito/callback`;
  const tokens = await exchangeCognitoAuthCode({
    config,
    code,
    codeVerifier: verifier,
    redirectUri,
  });

  if (!tokens?.id_token) {
    return redirectError("cognito_token_exchange_failed");
  }

  const verified = await verifyCognitoIdToken(tokens.id_token);
  if (!verified) {
    return redirectError("cognito_invalid_id_token");
  }

  let user = await storage.getUserByCognitoSub(verified.sub);
  if (!user) {
    let candidate = deriveHandle(verified.name, verified.email);
    const conflict = await storage.getUserByUsername(candidate);
    if (conflict) {
      candidate = `${candidate}_${crypto.randomInt(100, 999)}`;
    }
    user = {
      id: generateId("usr"),
      username: candidate,
      displayName: verified.name || candidate,
      authProvider: "cognito-google",
      cognitoSub: verified.sub,
      email: verified.email,
      createdAt: new Date().toISOString(),
    };
    await storage.saveUser(user);
  }

  const jwt = await signSessionJwt({
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    authProvider: user.authProvider,
  });

  const res = NextResponse.redirect(new URL(safeReturnTo, origin));
  res.cookies.delete("sss_cognito_state");
  res.cookies.delete("sss_cognito_verifier");
  res.cookies.delete("sss_cognito_return");
  attachSessionCookie(res, jwt, req);
  return res;
}
