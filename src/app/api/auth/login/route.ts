import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, signSessionJwt } from "@/lib/auth/jwt";
import { validateUsername, verifyPassword } from "@/lib/auth/password";
import { storage } from "@/lib/storage/fileStore";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
    };

    const uCheck = validateUsername(body.username ?? "");
    if (!uCheck.ok) {
      return NextResponse.json(
        { error: "Enter a valid username and password." },
        { status: 400 }
      );
    }

    const user = await storage.getUserByUsername(uCheck.username);
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    if (!verifyPassword(body.password ?? "", user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    const jwt = await signSessionJwt({
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      authProvider: user.authProvider,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        authProvider: user.authProvider,
      },
    });
    attachSessionCookie(res, jwt, req);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Sign in failed." },
      { status: 500 }
    );
  }
}
