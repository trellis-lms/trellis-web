import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerTutor } from "@/features/learning/learner/tutor/LearnerTutor";
export const generateMetadata = createLocalizedMetadata("learnerTutor.title");
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ course?: string; lesson?: string }>;
}) {
  setRequestLocale((await params).locale);
  const query = await searchParams;
  return <LearnerTutor requestedCourse={query.course} requestedLesson={query.lesson} />;
}
