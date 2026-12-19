import { createLocalizedMetadata } from "@/i18n/metadata";
import { setRequestLocale } from "next-intl/server";
import { CourseStudioPage } from "@/features/learning/studio/course/CourseStudioPage";
import type { Locale } from "@/i18n/routing";

export const generateMetadata = createLocalizedMetadata("instructor.course.title");

type PageProps = { params: Promise<{ locale: Locale; courseSlug: string }> };

export default async function CourseStudioRoute({ params }: PageProps) {
  const { locale, courseSlug } = await params;
  setRequestLocale(locale);
  return <CourseStudioPage courseSlug={courseSlug} />;
}
