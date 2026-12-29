import { AdminFeedbackPage } from "@/features/admin/feedback/AdminFeedbackPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("feedback.admin.title");

export default function Page() {
  return <AdminFeedbackPage />;
}
