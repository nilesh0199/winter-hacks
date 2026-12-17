import { ParticipantPortal } from "@/components/ParticipantPortal";

export default async function RevealPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ParticipantPortal token={token} />;
}
