import { AdminEventsPage } from "@/features/admin/operations/AdminEventsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.operations.views.deadLetters");

export default function Page() {
  return <AdminEventsPage deadLetters />;
}
