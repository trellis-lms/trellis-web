import { createLocalizedMetadata } from "@/i18n/metadata";
import { TeachingHome } from "@/features/learning/studio/home/TeachingHome";

export const generateMetadata = createLocalizedMetadata("teaching.home.title");

export default function Page() {
  return <TeachingHome />;
}
