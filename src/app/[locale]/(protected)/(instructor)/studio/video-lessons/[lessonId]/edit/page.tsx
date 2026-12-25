import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { LessonEditorSwitch } from "@/features/learning/studio/videoLessons/live/VideoLessonSwitches";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.editTitle");

export default async function EditVideoLessonRoute({
  params,
}: {
  params: Promise<{ locale: Locale; lessonId: string }>;
}) {
  const { locale, lessonId } = await params;
  setRequestLocale(locale);
  return <LessonEditorSwitch lessonId={decodeURIComponent(lessonId)} />;
}
