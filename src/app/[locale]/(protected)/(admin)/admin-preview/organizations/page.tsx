import { AdminGovernanceList } from "@/features/admin/governance/AdminGovernanceList";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspaceViews.organizations.title");

export default function Page() {
  return <AdminGovernanceList />;
}
