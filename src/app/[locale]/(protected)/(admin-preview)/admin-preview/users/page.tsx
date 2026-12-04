import { AdminUsersPage } from "@/features/admin/users/AdminUsersPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.users.title");

export default function Page() {
  return <AdminUsersPage />;
}
