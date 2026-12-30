import { AdminTranslationPage } from "@/features/admin/translation/AdminTranslationPage";
import { createLocalizedMetadata } from "@/i18n/metadata";

export const generateMetadata = createLocalizedMetadata("adminTranslation.title");

export default function Page() {
  return <AdminTranslationPage />;
}
