import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { LearnerTutor } from "@/features/learning/learner/tutor/LearnerTutor";
export const generateMetadata = createLocalizedMetadata("learnerTutor.title");
export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale; conversationId: string }>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  return <LearnerTutor key={values.conversationId} conversationId={values.conversationId} />;
}
