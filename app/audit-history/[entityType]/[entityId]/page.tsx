import { AuditHistoryPageClient } from "./AuditHistoryPageClient";

type Props = {
  params: Promise<{ entityType: string; entityId: string }>;
};

export default async function AuditHistoryPage({ params }: Props) {
  const { entityType, entityId } = await params;
  return (
    <AuditHistoryPageClient
      entityType={decodeURIComponent(entityType)}
      entityId={decodeURIComponent(entityId)}
    />
  );
}
