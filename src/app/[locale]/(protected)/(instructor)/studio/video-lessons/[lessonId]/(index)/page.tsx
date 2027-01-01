import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ASSIGN_LESSON_PARAM } from "@/shared/constants/routes/studio.routes";
import { LessonDetailSwitch } from "@/features/learning/studio/videoLessons/live/VideoLessonSwitches";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.detailTitle");

export default async function VideoLessonDetailRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale; lessonId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, lessonId } = await params;
  setRequestLocale(locale);
  const opensAssign = (await searchParams)[ASSIGN_LESSON_PARAM] !== undefined;
  return <LessonDetailSwitch lessonId={decodeURIComponent(lessonId)} opensAssign={opensAssign} />;
}
