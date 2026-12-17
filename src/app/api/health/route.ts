import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "secret-santa-sorted",
    timestamp: new Date().toISOString(),
  });
}
