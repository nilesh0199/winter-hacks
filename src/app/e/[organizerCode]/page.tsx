import { OrganizerDashboard } from "@/components/OrganizerDashboard";

export default async function OrganizerPage({
  params,
}: {
  params: Promise<{ organizerCode: string }>;
}) {
  const { organizerCode } = await params;
  return <OrganizerDashboard organizerCode={organizerCode} />;
}
