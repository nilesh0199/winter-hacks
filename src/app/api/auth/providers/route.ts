import { NextResponse } from "next/server";
import { isCognitoGoogleConfigured } from "@/lib/auth/cognito";

export async function GET() {
  return NextResponse.json({
    cognitoGoogleConfigured: isCognitoGoogleConfigured(),
    region: process.env.AWS_COGNITO_REGION || "ap-south-1",
  });
}
