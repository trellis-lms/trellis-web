import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { NewVideoLessonPage } from "@/features/learning/studio/videoLessons/create/NewVideoLessonPage";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.newTitle");

export default async function NewVideoLessonRoute({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <NewVideoLessonPage />;
}
