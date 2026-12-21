import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ASSIGN_LESSON_PARAM } from "@/shared/constants/routes/studio.routes";
import { VideoLessonDetail } from "@/features/learning/studio/videoLessons/detail/VideoLessonDetail";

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
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  const opensAssign = (await searchParams)[ASSIGN_LESSON_PARAM] !== undefined;
  return <VideoLessonDetail lessonId={decodeURIComponent(lessonId)} opensAssign={opensAssign} />;
}
