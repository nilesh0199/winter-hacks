import { NextRequest, NextResponse } from "next/server";
import { generateId } from "@/lib/crypto/seal";
import { attachSessionCookie, signSessionJwt } from "@/lib/auth/jwt";
import { hashPassword, validateUsername } from "@/lib/auth/password";
import { storage } from "@/lib/storage/fileStore";
import type { UserAccount } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
      displayName?: string;
    };

    const uCheck = validateUsername(body.username ?? "");
    if (!uCheck.ok) {
      return NextResponse.json({ error: uCheck.error }, { status: 400 });
    }

    const password = body.password ?? "";
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await storage.getUserByUsername(uCheck.username);
    if (existing) {
      return NextResponse.json(
        { error: `Username "@${uCheck.username}" is already taken.` },
        { status: 409 }
      );
    }

    const user: UserAccount = {
      id: generateId("usr"),
      username: uCheck.username,
      displayName: (body.displayName ?? "").trim() || uCheck.username,
      authProvider: "password",
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    await storage.saveUser(user);
    const jwt = await signSessionJwt({
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      authProvider: user.authProvider,
    });

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          authProvider: user.authProvider,
        },
      },
      { status: 201 }
    );
    attachSessionCookie(res, jwt, req);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Could not create account." },
      { status: 500 }
    );
  }
}
