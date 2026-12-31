import { AdminAnnouncementsPage } from "@/features/admin/settings/AdminAnnouncementsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.workspace.announcementsTitle");

export default async function Page({ params }: { params: Promise<{ announcementId: string }> }) {
  const { announcementId } = await params;
  return <AdminAnnouncementsPage announcementId={announcementId} />;
}
