import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "sss_session";

export interface SessionUser {
  userId: string;
  username: string;
  displayName: string;
  authProvider: "password" | "cognito-google" | "google";
}

function getJwtSecretBytes(): Uint8Array {
  const raw =
    process.env.JWT_SECRET ||
    process.env.APP_SEAL_SECRET ||
    "dev-only-jwt-secret-change-in-aws-production";
  return new TextEncoder().encode(raw);
}

export async function signSessionJwt(user: SessionUser): Promise<string> {
  return new SignJWT({
    username: user.username,
    displayName: user.displayName,
    authProvider: user.authProvider,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.userId)
    .setIssuer("secret-santa-sorted")
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecretBytes());
}

export async function verifySessionJwt(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      issuer: "secret-santa-sorted",
    });
    if (!payload.sub || typeof payload.username !== "string") return null;
    return {
      userId: payload.sub,
      username: payload.username,
      displayName:
        typeof payload.displayName === "string"
          ? payload.displayName
          : payload.username,
      authProvider:
        payload.authProvider === "cognito-google"
          ? "cognito-google"
          : payload.authProvider === "google"
            ? "google"
            : "password",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(
  req?: NextRequest
): Promise<SessionUser | null> {
  try {
    const token = req
      ? req.cookies.get(SESSION_COOKIE_NAME)?.value
      : (await cookies()).get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionJwt(token);
  } catch {
    return null;
  }
}

export function attachSessionCookie(
  res: NextResponse,
  token: string,
  req?: NextRequest
): void {
  const isProd = process.env.NODE_ENV === "production";
  const proto = req?.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const host = (req?.headers.get("host") || req?.nextUrl.hostname || "").split(":")[0].toLowerCase();
  const isLocalHttp =
    req && proto !== "https" && req.nextUrl.protocol !== "https:" &&
    (host === "localhost" || host === "127.0.0.1" || host === "::1");
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: isProd && !isLocalHttp,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getCognitoJwks(region: string, userPoolId: string) {
  const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
  let jwks = jwksCache.get(issuer);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
    jwksCache.set(issuer, jwks);
  }
  return { issuer, jwks };
}

/**
 * Cryptographically verifies an Amazon Cognito ID token (issued after Google
 * federation via Cognito Hosted UI) against the User Pool's official JWKS endpoint.
 */
export async function verifyCognitoIdToken(idToken: string): Promise<{
  sub: string;
  email?: string;
  name?: string;
  cognitoUsername?: string;
} | null> {
  const region = process.env.AWS_COGNITO_REGION || "ap-south-1";
  const userPoolId = process.env.AWS_COGNITO_USER_POOL_ID;
  const clientId = process.env.AWS_COGNITO_CLIENT_ID;
  if (!userPoolId || !clientId) return null;

  try {
    const { issuer, jwks } = getCognitoJwks(region, userPoolId);
    const { payload } = await jwtVerify(idToken, jwks, {
      issuer,
      audience: clientId,
    });
    if (!payload.sub || payload.token_use !== "id") return null;
    return {
      sub: payload.sub,
      email: typeof payload.email === "string" ? payload.email : undefined,
      name: typeof payload.name === "string" ? payload.name : undefined,
      cognitoUsername:
        typeof payload["cognito:username"] === "string"
          ? payload["cognito:username"]
          : undefined,
    };
  } catch {
    return null;
  }
}
