import { OrganizerDashboard } from "@/components/OrganizerDashboard";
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

  return (
    <OrganizerDashboard
      organizerCode={organizerCode}
      initialExchange={exchange ? sanitizeForOrganizer(exchange) : null}
      initialNotFound={!exchange}
    />
  );
}
