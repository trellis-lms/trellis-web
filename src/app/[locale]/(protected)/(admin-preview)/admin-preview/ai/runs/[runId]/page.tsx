import { AdminAiRunsPage } from "@/features/admin/ai/AdminAiRunsPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminAi.views.runs");
export default async function Page({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  return <AdminAiRunsPage runId={runId} />;
}
