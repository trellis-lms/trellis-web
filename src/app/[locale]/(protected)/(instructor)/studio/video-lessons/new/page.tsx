import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { NewLessonSwitch } from "@/features/learning/studio/videoLessons/live/VideoLessonSwitches";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.newTitle");

export default async function NewVideoLessonRoute({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NewLessonSwitch />;
}
