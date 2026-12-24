import { AdminAuditPage } from "@/features/admin/audit/AdminAuditPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.auditLog.title");

export default function Page() {
  return <AdminAuditPage />;
}
