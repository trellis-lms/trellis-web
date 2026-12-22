import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { VideoLessonEditor } from "@/features/learning/studio/videoLessons/editor/VideoLessonEditor";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.editTitle");

export default async function EditVideoLessonRoute({
  params,
}: {
  params: Promise<{ locale: Locale; lessonId: string }>;
}) {
  const { locale, lessonId } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <VideoLessonEditor lessonId={decodeURIComponent(lessonId)} />;
}
