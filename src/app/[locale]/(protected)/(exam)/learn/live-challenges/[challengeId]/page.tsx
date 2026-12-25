import { setRequestLocale } from "next-intl/server";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { ExamFrame } from "@/features/learning/shared/assessment/ExamFrame";
import { getLearningComponentMessages } from "@/features/learning/shared/LearningInternationalization";
import { LivePlayerSwitch } from "@/features/learning/learner/liveChallenge/LivePlayerSwitch";

export const generateMetadata = createLocalizedMetadata("liveChallenge.classTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale; challengeId: string }> }) {
  const { locale, challengeId } = await params;
  setRequestLocale(locale);
  return (
    <ExamFrame componentMessages={await getLearningComponentMessages()}>
      <LivePlayerSwitch roomId={decodeURIComponent(challengeId)} />
    </ExamFrame>
  );
}
