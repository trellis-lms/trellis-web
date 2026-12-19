import { getTranslations } from "next-intl/server";
import { LearnerLibrary } from "@/features/learning/learner/library/LearnerLibrary";
export async function generateMetadata() {
  const t = await getTranslations("learnerLibrary");
  return { title: t("title") };
}
export default function Page() {
  return <LearnerLibrary />;
}
