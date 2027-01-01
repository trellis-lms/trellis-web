import { getTranslations } from "next-intl/server";
import { ReviewHomeSwitch } from "@/features/learning/learner/review/ReviewSwitch";
export async function generateMetadata() {
  const t = await getTranslations("learnerReview");
  return { title: t("title") };
}
export default function Page() {
  return <ReviewHomeSwitch />;
}
