import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";
import { StudentPaperPage } from "@/features/learning/studio/results/StudentPaperPage";
import type { Locale } from "@/i18n/routing";
export const generateMetadata = createLocalizedMetadata("instructor.grading.paperTitle");
export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale; sessionId: string; attemptId: string }>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  // Attempt ids carry ":" separators, which this runtime leaves encoded in route params.
  let ids: { sessionId: string; attemptId: string };
  try {
    ids = {
      sessionId: decodeURIComponent(values.sessionId),
      attemptId: decodeURIComponent(values.attemptId),
    };
  } catch {
    notFound();
  }
  return <StudentPaperPage sessionId={ids.sessionId} attemptId={ids.attemptId} />;
}
