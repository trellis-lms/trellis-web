import { AdminOverviewPage } from "@/features/admin/overview/AdminOverviewPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.overview.title");

export default function Page() {
  return <AdminOverviewPage />;
}
