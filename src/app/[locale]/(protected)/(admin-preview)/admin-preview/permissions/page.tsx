import { AdminPermissionsPage } from "@/features/admin/access/AdminPermissionsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.permissionsTitle");

export default function Page() {
  return <AdminPermissionsPage />;
}
