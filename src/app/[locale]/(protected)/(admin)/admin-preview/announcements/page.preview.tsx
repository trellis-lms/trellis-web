import { AdminAnnouncementsPage } from "@/features/admin/settings/AdminAnnouncementsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspace.announcementsTitle");

export default function Page() {
  return <AdminAnnouncementsPage />;
}
