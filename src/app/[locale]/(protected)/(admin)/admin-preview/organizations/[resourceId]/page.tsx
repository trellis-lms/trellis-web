import { AdminGovernanceDetail } from "@/features/admin/governance/AdminGovernanceDetail";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspaceViews.organizations.title");

export default async function Page({ params }: { params: Promise<{ resourceId: string }> }) {
  const { resourceId } = await params;
  return <AdminGovernanceDetail resourceId={resourceId} />;
}
