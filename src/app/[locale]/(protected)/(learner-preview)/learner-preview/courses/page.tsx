import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerCourseCollection } from "@/features/learning/learner/shared/LearnerCourseCollection";
export const generateMetadata = createLocalizedMetadata("learning.nav.myCourses");
export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("learning.nav");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">{t("myCourses")}</h1>
      <LearnerCourseCollection />
    </div>
  );
}
