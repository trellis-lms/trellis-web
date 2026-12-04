import { AdminGrantsPage } from "@/features/admin/access/AdminGrantsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.access.grantsTitle");

export default function Page() {
  return <AdminGrantsPage />;
}
