import { AdminDatasetsPage } from "@/features/admin/content/AdminDatasetsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminContent.views.datasets");
export default function Page() {
  return <AdminDatasetsPage />;
}
