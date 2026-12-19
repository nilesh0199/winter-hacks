import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/jwt";
import { storage } from "@/lib/storage/fileStore";

export async function GET(req: NextRequest) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ user: null, organized: [], participating: [] });
  }

  const { organized, participating } = await storage.listExchangesForUser(
    session.userId
  );

  return NextResponse.json({
    user: session,
    organized: organized.map((ex) => {
      const active = ex.participants.filter((p) => p.status === "active");
      return {
        id: ex.id,
        title: ex.title,
        joinCode: ex.joinCode || ex.id.slice(-6).toUpperCase(),
        organizerCode: ex.organizerCode,
        status: ex.status,
        activeCount: active.length,
        revealedCount: active.filter((p) => p.hasRevealed).length,
        wishlistCount: active.filter((p) => p.wishlist.length > 0).length,
        revealNightOpen: Boolean(ex.revealNightOpen),
        budgetAmount: ex.budgetAmount,
        currency: ex.currency,
      };
    }),
    participating: participating.map(({ exchange, participantId }) => {
      const self = exchange.participants.find((p) => p.id === participantId)!;
      return {
        exchangeId: exchange.id,
        title: exchange.title,
        joinCode: exchange.joinCode || exchange.id.slice(-6).toUpperCase(),
        status: exchange.status,
        participantName: self.name,
        revealToken: self.revealToken,
        hasRevealed: self.hasRevealed,
        hasGiftStatus: Boolean(self.giftStatus),
        revealNightOpen: Boolean(exchange.revealNightOpen),
        latestCheer: exchange.cheers?.[0]?.message ?? null,
        budgetAmount: exchange.budgetAmount,
        currency: exchange.currency,
      };
    }),
  });
}
