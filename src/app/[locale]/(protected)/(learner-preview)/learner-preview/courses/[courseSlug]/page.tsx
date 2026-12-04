import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerPreviewCourse } from "@/features/learning/learner/courses/LearnerPreviewCourse";
export const generateMetadata = createLocalizedMetadata("learnerPractice.lessons");
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale; courseSlug: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  return (
    <LearnerPreviewCourse courseSlug={values.courseSlug} requestedLesson={(await searchParams).lesson} />
  );
}
