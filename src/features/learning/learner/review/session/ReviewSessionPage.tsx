"use client";

import { Suspense, use } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { reviewDecks } from "@/entities/learning/review/review.stats";
import { isWordTopic } from "@/entities/learning/review/review.topics";
import { getScheduler, type FsrsScheduler } from "@/entities/learning/review/reviewScheduler";
import { sentenceAttempts } from "@/entities/learning/videoPractice/videoPractice.selectors";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import {
  LEARNING_ROUTES,
  REVIEW_DECK_PARAM,
  REVIEW_LANGUAGE_PARAM,
  REVIEW_MORE_NEW,
  REVIEW_MORE_PARAM,
  REVIEW_TOPIC_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { useDeckLabel } from "../shared/useDeckLabel";
import { lessonHref } from "../shared/lessonHref";
import { SessionBoard } from "./SessionBoard";
import { useReviewSession } from "./useReviewSession";

/**
 * The review session: one card at a time, the answer on Space, the rating on
 * 1–4, the last answer back on Z. The scheduler loads with this page only.
 */
export function ReviewSessionPage() {
  const t = useTranslations("learnerReview.session");
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96 rounded-card" aria-label={t("loading")} />}>
      <SessionLoader />
    </Suspense>
  );
}

function SessionLoader() {
  const t = useTranslations("learnerReview.session");
  const preview = useOptionalInstructorPreview();
  const scheduler = use(getScheduler());
  // A new scope (a topic handing on to the whole day) is a new session, so its queue is built again.
  const scopeKey = useSearchParams().toString();
  if (!preview) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return <ActiveSession key={scopeKey} scheduler={scheduler} />;
}

function ActiveSession({ scheduler }: { scheduler: FsrsScheduler }) {
  const t = useTranslations("learnerReview.session"),
    tTopics = useTranslations("learnerReview.topics"),
    deckLabel = useDeckLabel();
  const params = useSearchParams();
  const deckId = params.get(REVIEW_DECK_PARAM);
  const topic = params.get(REVIEW_TOPIC_PARAM);
  const session = useReviewSession(scheduler, {
    deckId,
    topic: isWordTopic(topic) ? topic : null,
    language: params.get(REVIEW_LANGUAGE_PARAM),
    extraNew: params.get(REVIEW_MORE_PARAM) === REVIEW_MORE_NEW,
  });
  const preview = useOptionalInstructorPreview();
  const deck =
    deckId && preview
      ? reviewDecks(preview.model, preview.learnerIdentity.id, session.now).find((item) => item.id === deckId)
      : undefined;
  return (
    <SessionBoard
      session={session}
      title={
        isWordTopic(topic)
          ? t("scopeTopic", { topic: tTopics(`names.${topic}`) })
          : deck
            ? deckLabel(deck)
            : t("scopeToday")
      }
      homeHref={isWordTopic(topic) ? LEARNING_ROUTES.reviewTopic(topic) : LEARNING_ROUTES.review}
      homeLabel={
        isWordTopic(topic) ? t("backToTopic", { topic: tTopics(`names.${topic}`) }) : t("empty.back")
      }
      linksOf={(card) =>
        preview
          ? card.sources.flatMap(
              (source) => lessonHref(preview.model, preview.learnerIdentity.id, source) ?? [],
            )
          : []
      }
      attemptsOf={(card) =>
        preview && card.sentence
          ? sentenceAttempts(
              preview.model,
              preview.learnerIdentity.id,
              card.sentence.videoId,
              card.sentence.textKey,
            )
          : []
      }
    />
  );
}
