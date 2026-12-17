import { GroupInviteClient } from "@/components/GroupInviteClient";

export default async function JoinExchangePage({
  params,
}: {
  params: Promise<{ joinCode: string }>;
}) {
  const { joinCode } = await params;
  return <GroupInviteClient joinCode={decodeURIComponent(joinCode)} />;
}
