import { describe, expect, it } from "vitest";
import { buildCognitoGoogleAuthorizeUrl, generatePkcePair } from "../cognito";
import { hashPassword, validateUsername, verifyPassword } from "../password";
import { signSessionJwt, verifySessionJwt } from "../jwt";

describe("Username & Password Auth", () => {
  it("validates clean usernames without requiring email addresses", () => {
    expect(validateUsername("aarav_dev").ok).toBe(true);
    expect(validateUsername("Nilesh.01").username).toBe("nilesh.01");
    expect(validateUsername("ab").ok).toBe(false);
    expect(validateUsername("user@gmail.com").ok).toBe(false);
  });

  it("hashes and verifies passwords with per-user scrypt salts", () => {
    const hashA = hashPassword("winter-2026");
    const hashB = hashPassword("winter-2026");
    expect(hashA).not.toBe(hashB);
    expect(verifyPassword("winter-2026", hashA)).toBe(true);
    expect(verifyPassword("wrong-pass", hashA)).toBe(false);
  });

  it("signs and verifies HS256 JWT session tokens", async () => {
    const token = await signSessionJwt({
      userId: "usr_123",
      username: "palak_ui",
      displayName: "Palak",
      authProvider: "password",
    });

    const verified = await verifySessionJwt(token);
    expect(verified).toEqual({
      userId: "usr_123",
      username: "palak_ui",
      displayName: "Palak",
      authProvider: "password",
    });

    expect(await verifySessionJwt(`${token}tampered`)).toBeNull();
  });

  it("builds valid S256 PKCE Cognito Google OAuth2 authorize URLs", () => {
    const { verifier, challenge, state } = generatePkcePair();
    expect(verifier.length).toBeGreaterThan(20);
    expect(challenge.length).toBeGreaterThan(20);

    const authUrl = buildCognitoGoogleAuthorizeUrl({
      config: {
        region: "ap-south-1",
        userPoolId: "ap-south-1_TestPool",
        clientId: "testclientid123",
        domain: "https://secret-santa.auth.ap-south-1.amazoncognito.com",
      },
      redirectUri: "http://localhost:3000/api/auth/cognito/callback",
      state,
      codeChallenge: challenge,
    });

    const parsed = new URL(authUrl);
    expect(parsed.searchParams.get("identity_provider")).toBe("Google");
    expect(parsed.searchParams.get("code_challenge_method")).toBe("S256");
    expect(parsed.searchParams.get("state")).toBe(state);
  });
});
