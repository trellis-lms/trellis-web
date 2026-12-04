import { AdminEventsPage } from "@/features/admin/operations/AdminEventsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.operations.views.events");

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <AdminEventsPage eventId={eventId} />;
}
