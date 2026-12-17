import { NextRequest, NextResponse } from "next/server";
import {
  buildCognitoGoogleAuthorizeUrl,
  generatePkcePair,
  getCognitoConfig,
} from "@/lib/auth/cognito";

function getOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const config = getCognitoConfig();
  if (!config) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "AWS Cognito Google Login is not configured in environment variables yet.",
      },
      { status: 503 }
    );
  }

  const returnToRaw = req.nextUrl.searchParams.get("returnTo") || "/account";
  const safeReturnTo =
    returnToRaw.startsWith("/") && !returnToRaw.startsWith("//")
      ? returnToRaw
      : "/account";

  const origin = getOrigin(req);
  const redirectUri = `${origin}/api/auth/cognito/callback`;
  const { verifier, challenge, state } = generatePkcePair();

  const authorizeUrl = buildCognitoGoogleAuthorizeUrl({
    config,
    redirectUri,
    state,
    codeChallenge: challenge,
  });

  const res = NextResponse.redirect(authorizeUrl);
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
    secure: process.env.NODE_ENV === "production",
  };
  res.cookies.set("sss_cognito_state", state, cookieOpts);
  res.cookies.set("sss_cognito_verifier", verifier, cookieOpts);
  res.cookies.set("sss_cognito_return", safeReturnTo, cookieOpts);
  return res;
}
