import { setRequestLocale } from "next-intl/server";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { createLocalizedMetadata, NO_INDEX_METADATA } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamLinkPage } from "@/features/examLink/pages/ExamLinkPage";
import { EXAM_LINK_SCREENS } from "@/features/examLink/pages/examLink.constants";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";

export const generateMetadata = createLocalizedMetadata("learnerRounds.exam.metaTitle", {
  ...NO_INDEX_METADATA,
  // The general picture and a general title: nothing from inside the class.
  publicPath: ({ code = "" }) => EXAM_LINK_ROUTES.take(decodeURIComponent(code)),
});

export default async function ExamLinkTakeRoute({
  params,
}: {
  params: Promise<{ locale: Locale; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  // No site header or footer while answering; the frame gives the toasts.
  return (
    <ExamFrame>
      <ExamLinkPage code={decodeURIComponent(code)} screen={EXAM_LINK_SCREENS.TAKE} />
    </ExamFrame>
  );
}
