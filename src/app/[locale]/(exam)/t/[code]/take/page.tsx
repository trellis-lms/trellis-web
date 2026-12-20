import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata, NO_INDEX_METADATA } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamLinkPage } from "@/features/examLink/pages/ExamLinkPage";
import { EXAM_LINK_SCREENS } from "@/features/examLink/pages/examLink.constants";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";

export const generateMetadata = createLocalizedMetadata("learnerRounds.exam.metaTitle", NO_INDEX_METADATA);

export default async function ExamLinkTakeRoute({
  params,
}: {
  params: Promise<{ locale: Locale; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const componentMessages = await getLearningComponentMessages();
  // No site header or footer while answering; the frame gives the toasts and component messages.
  return (
    <ExamFrame componentMessages={componentMessages}>
      <ExamLinkPage
        code={decodeURIComponent(code)}
        screen={EXAM_LINK_SCREENS.TAKE}
        componentMessages={componentMessages}
      />
    </ExamFrame>
  );
}
