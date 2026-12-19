import { AdminJobsPage } from "@/features/admin/operations/AdminJobsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminAccess.operations.views.jobs");

export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <AdminJobsPage jobId={jobId} />;
}
