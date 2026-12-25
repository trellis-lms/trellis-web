import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { LessonsSwitch } from "@/features/learning/studio/videoLessons/live/VideoLessonSwitches";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.listTitle");

export default async function VideoLessonsPageRoute({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LessonsSwitch />;
}
