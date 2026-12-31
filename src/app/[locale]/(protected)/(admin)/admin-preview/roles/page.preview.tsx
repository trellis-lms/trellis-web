import { AdminRolesPage } from "@/features/admin/access/AdminRolesPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.rolesTitle");

export default function Page() {
  return <AdminRolesPage />;
}
