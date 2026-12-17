import { AdminDatasetsPage } from "@/features/admin/content/AdminDatasetsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminContent.views.datasets");
export default async function Page({ params }: { params: Promise<{ datasetId: string }> }) {
  const { datasetId } = await params;
  return <AdminDatasetsPage datasetId={datasetId} />;
}
