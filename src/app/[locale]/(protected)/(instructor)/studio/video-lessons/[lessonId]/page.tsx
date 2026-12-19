import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { VideoLessonDetail } from "@/features/learning/studio/videoLessons/detail/VideoLessonDetail";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.detailTitle");

export default async function VideoLessonDetailRoute({
  params,
}: {
  params: Promise<{ locale: Locale; lessonId: string }>;
}) {
  const { locale, lessonId } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <VideoLessonDetail lessonId={decodeURIComponent(lessonId)} />;
}
