import { AdminCaptionSourcesPage } from "@/features/admin/captionSources/AdminCaptionSourcesPage";
import { createLocalizedMetadata } from "@/i18n/metadata";
export const generateMetadata = createLocalizedMetadata("adminCaptions.title");
export default function Page() {
  return <AdminCaptionSourcesPage />;
}
