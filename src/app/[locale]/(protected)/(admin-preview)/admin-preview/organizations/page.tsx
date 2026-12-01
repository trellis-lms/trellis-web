import { AdminGovernanceList } from "@/features/admin/governance/AdminGovernanceList";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { WORKSPACE_VIEWS } from "@/entities/adminWorkspace/adminWorkspace.constants";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspaceViews.organizations.title");

export default function Page() {
  return <AdminGovernanceList view={WORKSPACE_VIEWS.ORGANIZATIONS} />;
}
