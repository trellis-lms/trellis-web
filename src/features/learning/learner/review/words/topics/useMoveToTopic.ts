"use client";

import { useTranslations } from "next-intl";
import type { WordTopic } from "@/entities/learning/review/review.types";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

/** Puts words in a topic and says so: a moved word often leaves the list the learner is looking at. */
export function useMoveToTopic() {
  const t = useTranslations("learnerReview.topics"),
    preview = useInstructorPreview(),
    toast = useAppToast();
  return (cardIds: readonly string[], topic: WordTopic) => {
    const result = preview.setCardsTopic(cardIds, topic);
    toast(
      result.ok
        ? { body: t("moved", { count: cardIds.length, topic: t(`names.${topic}`) }) }
        : { body: t("moveFailed"), tone: TOAST_TONES.ERROR },
    );
  };
}
