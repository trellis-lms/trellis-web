import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { LivePaperPage } from "@/features/learning/studio/results/live/LivePaperPage";
import type { Locale } from "@/i18n/routing";
import { isRoundsMocked } from "@/mocks/domains";

type PageProps = { params: Promise<{ locale: Locale; attemptId: string }> };

// The sessions layout above sets a plain title, which drops the locale template for this deeper page.
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale });
  return { title: { absolute: `${t("instructor.grading.paperTitle")} | ${t("common.metadata.siteName")}` } };
}

/** A paper by its own id: a notice about a hand-in knows the paper, not the round. */
export default async function Page({ params }: PageProps) {
  const { locale, attemptId } = await params;
  setRequestLocale(locale);
  // The sample papers live under their round.
  if (isRoundsMocked()) notFound();
  return <LivePaperPage attemptId={attemptId} />;
}
