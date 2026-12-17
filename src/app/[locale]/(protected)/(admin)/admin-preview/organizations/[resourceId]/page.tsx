import { AdminGovernanceDetail } from "@/features/admin/governance/AdminGovernanceDetail";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { WORKSPACE_VIEWS } from "@/entities/adminWorkspace/adminWorkspace.constants";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspaceViews.organizations.title");

export default async function Page({ params }: { params: Promise<{ resourceId: string }> }) {
  const { resourceId } = await params;
  return <AdminGovernanceDetail view={WORKSPACE_VIEWS.ORGANIZATIONS} resourceId={resourceId} />;
}
