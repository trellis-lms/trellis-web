"use client";

import { useTranslations } from "next-intl";
import { toWireTopic } from "@/entities/learning/review/review.mappers";
import { useSetCardTopic } from "@/entities/learning/review/review.queries";
import type { WordTopic } from "@/entities/learning/review/review.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { isReviewMocked } from "@/mocks/domains";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

/** Puts words in a topic and says so: a moved word often leaves the list the learner is looking at. */
export function useMoveToTopic() {
  const t = useTranslations("learnerReview.topics"),
    preview = useOptionalInstructorPreview(),
    setTopic = useSetCardTopic(),
    toast = useAppToast();
  const moved = (count: number, topic: WordTopic) =>
    toast({ body: t("moved", { count, topic: t(`names.${topic}`) }) });
  const failed = () => toast({ body: t("moveFailed"), tone: TOAST_TONES.ERROR });
  return (cardIds: readonly string[], topic: WordTopic, onMoved?: () => void) => {
    if (!isReviewMocked()) {
      setTopic.mutate(
        { cardIds, topic: toWireTopic(topic) },
        {
          onSuccess: () => {
            moved(cardIds.length, topic);
            onMoved?.();
          },
          onError: failed,
        },
      );
      return;
    }
    const result = preview?.setCardsTopic(cardIds, topic);
    if (result?.ok) moved(cardIds.length, topic);
    else failed();
  };
}
