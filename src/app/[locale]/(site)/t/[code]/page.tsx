import { setRequestLocale } from "next-intl/server";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { createLocalizedMetadata, NO_INDEX_METADATA } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamLinkPage } from "@/features/examLink/pages/ExamLinkPage";

export const generateMetadata = createLocalizedMetadata("examLink.meta.title", {
  ...NO_INDEX_METADATA,
  // The general picture and a general title: nothing from inside the class.
  publicPath: ({ code = "" }) => EXAM_LINK_ROUTES.exam(decodeURIComponent(code)),
});

export default async function ExamLinkRoute({
  params,
}: {
  params: Promise<{ locale: Locale; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  return <ExamLinkPage code={decodeURIComponent(code)} />;
}
