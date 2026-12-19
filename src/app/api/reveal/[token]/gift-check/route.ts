import { NextRequest, NextResponse } from "next/server";
import { authorizeRevealAccess } from "@/lib/auth/revealGuard";
import { unsealAssignment } from "@/lib/crypto/seal";
import { evaluateGiftFit } from "@/lib/gift-fit/analyzer";
import { storage } from "@/lib/storage/fileStore";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await storage.getExchangeByRevealToken(token);
  if (!found) {
    return NextResponse.json({ error: "Invalid link." }, { status: 404 });
  }

  const { exchange, participantId } = found;
  const self = exchange.participants.find((p) => p.id === participantId)!;
  const denied = await authorizeRevealAccess(req, exchange, self);
  if (denied) return denied;

  if (exchange.status !== "drawn" || self.status !== "active") {
    return NextResponse.json(
      { error: "Gift Fit Check unlocks once your match is drawn." },
      { status: 409 }
    );
  }

  const body = (await req.json()) as {
    proposedGift?: string;
    proposedPrice?: number;
  };
  const proposedGift = (body.proposedGift ?? "").trim();
  if (!proposedGift) {
    return NextResponse.json(
      { error: "Enter a gift idea to check." },
      { status: 400 }
    );
  }

  const sealed = exchange.sealedAssignments.find((s) => s.giverId === self.id);
  if (!sealed) {
    return NextResponse.json(
      { error: "Assignment not found." },
      { status: 404 }
    );
  }

  const { receiverId } = unsealAssignment(sealed.sealedPayload);
  const recipient = exchange.participants.find((p) => p.id === receiverId);
  if (!recipient) {
    return NextResponse.json(
      { error: "Recipient not found." },
      { status: 404 }
    );
  }

  const report = await evaluateGiftFit({
    proposedGift,
    proposedPrice:
      typeof body.proposedPrice === "number" && body.proposedPrice > 0
        ? body.proposedPrice
        : undefined,
    budgetAmount: exchange.budgetAmount,
    currency: exchange.currency,
    recipientCity: recipient.city,
    recipientPreferences: recipient.preferences,
    recipientVibeQuiz: recipient.vibeQuiz,
    recipientWishlist: recipient.wishlist,
    giverCity: self.city,
  });

  return NextResponse.json(report);
}
