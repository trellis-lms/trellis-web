import { AdminJobsPage } from "@/features/admin/operations/AdminJobsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.operations.views.jobs");

export default function Page() {
  return <AdminJobsPage />;
}
