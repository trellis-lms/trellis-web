import { createLocalizedMetadata } from "@/i18n/metadata";
import { TeachingHomePage } from "@/features/learning/studio/course/TeachingHomePage";

export const generateMetadata = createLocalizedMetadata("teaching.home.title");

export default function Page() {
  return <TeachingHomePage />;
}
