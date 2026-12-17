import { AdminAuditPage } from "@/features/admin/compliance/AdminAuditPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspace.auditTitle");

export default function Page() {
  return <AdminAuditPage />;
}
