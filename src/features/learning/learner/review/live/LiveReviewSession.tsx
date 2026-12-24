"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { toReviewDeck } from "@/entities/learning/review/review.mappers";
import { useReviewDecks } from "@/entities/learning/review/review.queries";
import { isWordTopic } from "@/entities/learning/review/review.topics";
import {
  LEARNING_ROUTES,
  REVIEW_DECK_PARAM,
  REVIEW_LANGUAGE_PARAM,
  REVIEW_MORE_NEW,
  REVIEW_MORE_PARAM,
  REVIEW_TOPIC_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { SessionBoard } from "../session/SessionBoard";
import { sourceVideoHref } from "../shared/sentenceVideoHref";
import { useDeckLabel } from "../shared/useDeckLabel";
import { useLiveReviewSession } from "./useLiveReviewSession";

const NO_ATTEMPTS: readonly never[] = [];

/** The review session on the backend; the scheduler library is not loaded, the server schedules. */
export function LiveReviewSession() {
  const t = useTranslations("learnerReview.session");
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96 rounded-card" aria-label={t("loading")} />}>
      <ScopedSession />
    </Suspense>
  );
}

function ScopedSession() {
  // A new scope (a topic handing on to the whole day) is a new session, so its queue is read again.
  const scopeKey = useSearchParams().toString();
  return <ActiveSession key={scopeKey} />;
}

function ActiveSession() {
  const t = useTranslations("learnerReview.session"),
    tTopics = useTranslations("learnerReview.topics"),
    deckLabel = useDeckLabel();
  const params = useSearchParams();
  const deckId = params.get(REVIEW_DECK_PARAM);
  const topic = params.get(REVIEW_TOPIC_PARAM);
  const session = useLiveReviewSession({
    deckId,
    topic: isWordTopic(topic) ? topic : null,
    language: params.get(REVIEW_LANGUAGE_PARAM),
    extraNew: params.get(REVIEW_MORE_PARAM) === REVIEW_MORE_NEW,
  });
  const decks = useReviewDecks();
  const deck = deckId ? decks.data?.map(toReviewDeck).find((item) => item.id === deckId) : undefined;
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
      linksOf={(card) => card.sources.flatMap((source) => sourceVideoHref(card, source) ?? [])}
      // Which exercise a sentence card gets follows its practice history, which the server does not serve yet.
      attemptsOf={() => NO_ATTEMPTS}
    />
  );
}
