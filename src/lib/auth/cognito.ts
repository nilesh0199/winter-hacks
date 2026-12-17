import crypto from "crypto";

export interface CognitoConfig {
  region: string;
  userPoolId: string;
  clientId: string;
  domain: string;
}

export function getCognitoConfig(): CognitoConfig | null {
  const region = (process.env.AWS_COGNITO_REGION || "ap-south-1").trim();
  const userPoolId = (process.env.AWS_COGNITO_USER_POOL_ID || "").trim();
  const clientId = (process.env.AWS_COGNITO_CLIENT_ID || "").trim();
  const domain = (process.env.AWS_COGNITO_DOMAIN || "")
    .trim()
    .replace(/\/+$/, "");

  if (!userPoolId || !clientId || !domain) return null;
  return { region, userPoolId, clientId, domain };
}

export function isCognitoGoogleConfigured(): boolean {
  return getCognitoConfig() !== null;
}

export function generatePkcePair(): {
  verifier: string;
  challenge: string;
  state: string;
} {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  const state = crypto.randomBytes(16).toString("base64url");
  return { verifier, challenge, state };
}

export function buildCognitoGoogleAuthorizeUrl(params: {
  config: CognitoConfig;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL(`${params.config.domain}/oauth2/authorize`);
  url.searchParams.set("identity_provider", "Google");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", params.config.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("code_challenge", params.codeChallenge);
  return url.toString();
}

export async function exchangeCognitoAuthCode(params: {
  config: CognitoConfig;
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<{ id_token?: string; access_token?: string } | null> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: params.config.clientId,
    code: params.code,
    redirect_uri: params.redirectUri,
    code_verifier: params.codeVerifier,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  const clientSecret = process.env.AWS_COGNITO_CLIENT_SECRET?.trim();
  if (clientSecret) {
    const basic = Buffer.from(
      `${params.config.clientId}:${clientSecret}`
    ).toString("base64");
    headers.Authorization = `Basic ${basic}`;
  }

  const res = await fetch(`${params.config.domain}/oauth2/token`, {
    method: "POST",
    headers,
    body: body.toString(),
  });
  if (!res.ok) return null;
  return (await res.json()) as { id_token?: string; access_token?: string };
}
