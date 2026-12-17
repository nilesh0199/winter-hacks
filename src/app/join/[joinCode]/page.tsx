import { GroupInviteClient, type InviteSummary } from "@/components/GroupInviteClient";
import { storage } from "@/lib/storage/fileStore";

export const dynamic = "force-dynamic";

export default async function JoinExchangePage({
  params,
}: {
  params: Promise<{ joinCode: string }>;
}) {
  const { joinCode: rawCode } = await params;
  const normalized = decodeURIComponent(rawCode).trim().toUpperCase();
  const exchange = await storage.getExchangeByJoinCode(normalized);

  if (!exchange) {
    return (
      <GroupInviteClient
        joinCode={normalized}
        initialInvite={null}
        initialNotFoundMsg="Invite link not found or invalid Group Code."
      />
    );
  }

  const initialInvite: InviteSummary = {
    id: exchange.id,
    title: exchange.title,
    description: exchange.description,
    joinCode: exchange.joinCode || normalized,
    budgetAmount: exchange.budgetAmount,
    currency: exchange.currency,
    shippingDeadline: exchange.shippingDeadline,
    exchangeDate: exchange.exchangeDate,
    exchangeTime: exchange.exchangeTime || "20:00",
    hostTimezone: exchange.hostTimezone || "Asia/Kolkata",
    status: exchange.status,
    minCycleLength: exchange.minCycleLength,
    activeCount: exchange.participants.filter((p) => p.status === "active")
      .length,
  };

  return (
    <GroupInviteClient
      joinCode={normalized}
      initialInvite={initialInvite}
      initialNotFoundMsg={null}
    />
  );
}
