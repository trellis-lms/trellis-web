"use client";

import { useTranslations } from "next-intl";
import { GuideTour, type GuideStep } from "@/ui/feedback/GuideTour";
import { GUIDE_STEP_IDS, GUIDE_TARGETS, type GuideStepId } from "./reviewHome.constants";

const STEP_TARGETS: Record<GuideStepId, string> = {
  save: GUIDE_TARGETS.DECKS,
  today: GUIDE_TARGETS.TODAY,
  rate: GUIDE_TARGETS.START,
  words: GUIDE_TARGETS.WORDS,
};

/** The four steps of the first-visit guide, with their text in the viewer's language. */
export function useReviewGuideSteps(): GuideStep[] {
  const t = useTranslations("learnerReview.guide.steps");
  return GUIDE_STEP_IDS.map((id) => ({
    id,
    targetId: STEP_TARGETS[id],
    title: t(`${id}.title`),
    body: t(`${id}.body`),
  }));
}

type Props = { step: number; onStepChange: (step: number) => void; onClose: () => void };

/** The tour over the real home: save a word, read Today, rate honestly, find the word list. */
export function ReviewGuide({ step, onStepChange, onClose }: Props) {
  const t = useTranslations("learnerReview.guide");
  const steps = useReviewGuideSteps();
  return (
    <GuideTour
      steps={steps}
      step={step}
      onStepChange={onStepChange}
      onClose={onClose}
      label={t("label")}
      stepCountLabel={t("count", { current: step + 1, total: steps.length })}
      labels={{ next: t("next"), back: t("back"), skip: t("skip"), done: t("done") }}
    />
  );
}
