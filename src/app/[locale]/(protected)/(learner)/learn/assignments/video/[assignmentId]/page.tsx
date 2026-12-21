import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { VideoAssignmentPage } from "@/features/learning/learner/assignments/videoLesson/VideoAssignmentPage";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.studentTitle");

export default async function VideoAssignmentPageRoute({
  params,
}: {
  params: Promise<{ locale: Locale; assignmentId: string }>;
}) {
  const { locale, assignmentId } = await params;
  setRequestLocale(locale);
  if (!mockedDomains().has(MOCK_DOMAIN.AUTH)) notFound();
  return <VideoAssignmentPage assignmentId={decodeURIComponent(assignmentId)} />;
}
