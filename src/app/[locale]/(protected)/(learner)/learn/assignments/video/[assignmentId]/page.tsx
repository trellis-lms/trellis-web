import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { VideoAssignmentSwitch } from "@/features/learning/learner/assignments/videoLesson/live/VideoAssignmentSwitch";

export const generateMetadata = createLocalizedMetadata("videoLessons.meta.studentTitle");

export default async function VideoAssignmentPageRoute({
  params,
}: {
  params: Promise<{ locale: Locale; assignmentId: string }>;
}) {
  const { locale, assignmentId } = await params;
  setRequestLocale(locale);
  return <VideoAssignmentSwitch assignmentId={decodeURIComponent(assignmentId)} />;
}
