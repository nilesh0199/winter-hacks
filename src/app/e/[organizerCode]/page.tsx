import { OrganizerDashboard } from "@/components/OrganizerDashboard";
import { checkOrganizerAccess } from "@/lib/auth/organizerGuard";
import { sanitizeForOrganizer } from "@/lib/sanitize";
import { storage } from "@/lib/storage/fileStore";

export const dynamic = "force-dynamic";

export default async function OrganizerPage({
  params,
}: {
  params: Promise<{ organizerCode: string }>;
}) {
  const { organizerCode } = await params;
  const exchange = await storage.getExchangeByOrganizerCode(organizerCode);

  if (!exchange) {
    return (
      <OrganizerDashboard
        organizerCode={organizerCode}
        initialExchange={null}
        initialNotFound
      />
    );
  }

  // Strictly block embedding participant reveal tokens or room data in unauthenticated SSR HTML
  const gate = await checkOrganizerAccess(exchange);
  if (gate) {
    return (
      <OrganizerDashboard
        organizerCode={organizerCode}
        initialExchange={null}
        initialGate={gate}
      />
    );
  }

  return (
    <OrganizerDashboard
      organizerCode={organizerCode}
      initialExchange={sanitizeForOrganizer(exchange)}
      initialNotFound={false}
    />
  );
}
