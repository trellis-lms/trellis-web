import { getTranslations } from "next-intl/server";
import { LearnerReview } from "@/features/learning/learner/review/LearnerReview";
export async function generateMetadata() {
  const t = await getTranslations("learnerReview");
  return { title: t("title") };
}
export default function Page() {
  return <LearnerReview />;
}
