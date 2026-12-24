import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isRoundsMocked } from "@/mocks/domains";
import { StudentPaperPage } from "@/features/learning/studio/results/StudentPaperPage";
import type { Locale } from "@/i18n/routing";
// The sessions layout above sets a plain title, which drops the locale template for this deeper page.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: { absolute: `${t("instructor.grading.paperTitle")} | ${t("common.metadata.siteName")}` } };
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale; sessionId: string; attemptId: string }>;
}) {
  const values = await params;
  setRequestLocale(values.locale);
  if (!isRoundsMocked()) notFound();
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
