"use client";

import { Suspense, use, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { videoLessonErrorKey } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { cardKindFor } from "@/entities/learning/review/review.selectors";
import { isWordTopic } from "@/entities/learning/review/review.topics";
import { getScheduler, type FsrsScheduler } from "@/entities/learning/review/reviewScheduler";
import { sentenceAttempts } from "@/entities/learning/videoPractice/videoPractice.selectors";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useRouter } from "@/i18n/navigation";
import {
  LEARNING_ROUTES,
  REVIEW_DECK_PARAM,
  REVIEW_LANGUAGE_PARAM,
  REVIEW_MORE_NEW,
  REVIEW_MORE_PARAM,
  REVIEW_TOPIC_PARAM,
} from "@/shared/constants/routes/learning.routes";
import { useLatest } from "@/shared/hooks/useLatest";
import { useSpeechSupport } from "@/shared/hooks/useSpeechSupport";
import { stopSpeaking } from "@/shared/lib/speech";
import { RotateCcw, X } from "@/ui/icons/lucide";
import { sourceLinkOf } from "../shared/sourceLink";
import { useWindowKeys } from "./useWindowKeys";
import { ReviewCardFace } from "./ReviewCardFace";
import { ReviewRatingBar } from "./ReviewRatingBar";
import { ReviewSummary } from "./ReviewSummary";
import { RATING_KEYS, KEYS, SESSION_ACTIONS_CLASSES } from "./reviewSession.constants";
import { useReviewSession } from "./useReviewSession";

// Only sentence cards need the exercises, and many sessions are words alone.
const SentenceCardFace = dynamic(() => import("./SentenceCardFace").then((mod) => mod.SentenceCardFace), {
  ssr: false,
  loading: () => <CardSkeleton />,
});

function CardSkeleton() {
  const t = useTranslations("learnerReview");
  return <Skeleton className="h-72 w-full rounded-card" aria-label={t("loading")} />;
}

/**
 * The review session, outside the app shell: one card at a time, the answer on Space, the rating on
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
  if (!preview) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return <ActiveSession scheduler={scheduler} />;
}

function ActiveSession({ scheduler }: { scheduler: FsrsScheduler }) {
  const t = useTranslations("learnerReview.session"),
    tSentence = useTranslations("learnerReview.sentence");
  const router = useRouter();
  const params = useSearchParams();
  const deckId = params.get(REVIEW_DECK_PARAM);
  const topic = params.get(REVIEW_TOPIC_PARAM);
  const extraNew = params.get(REVIEW_MORE_PARAM) === REVIEW_MORE_NEW;
  const canSpeak = useSpeechSupport();
  const session = useReviewSession(scheduler, {
    deckId,
    topic: isWordTopic(topic) ? topic : null,
    language: params.get(REVIEW_LANGUAGE_PARAM),
    extraNew,
  });
  const preview = useOptionalInstructorPreview();
  const [confirming, setConfirming] = useState(false);
  const { state, card, previews } = session;
  const latest = useLatest({ session, confirming });

  useWindowKeys((event) => {
    const { session: current, confirming: dialogOpen } = latest.current;
    if (dialogOpen || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    const typing =
      target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
    const key = event.key.toLowerCase();
    if (key === KEYS.UNDO && !typing) {
      event.preventDefault();
      current.undo();
    } else if (current.card?.sentence && target instanceof HTMLButtonElement && event.key === KEYS.REVEAL) {
      // The exercise's own buttons are pressed with Space; it must not give the answer away.
      return;
    } else if (event.key === KEYS.REVEAL && !typing && !current.state.revealed) {
      event.preventDefault();
      current.reveal();
    } else if (!typing && current.state.revealed && key in RATING_KEYS) {
      const rating = RATING_KEYS[key];
      if (rating) current.rate(rating);
    }
  });

  const homeHref = isWordTopic(topic) ? LEARNING_ROUTES.reviewTopic(topic) : LEARNING_ROUTES.review;
  function leave() {
    stopSpeaking();
    router.push(homeHref);
  }

  const kind = card ? cardKindFor(card, canSpeak) : null;
  const links =
    card && preview
      ? card.sources.flatMap(
          (source) => sourceLinkOf(preview.model, preview.learnerIdentity.id, source) ?? [],
        )
      : [];

  const actions =
    card && previews ? (
      <ReviewRatingBar
        revealed={state.revealed}
        previews={previews}
        now={session.now}
        ratings={session.ratings}
        isRevealSecondary={card.sentence !== null}
        onReveal={() => session.reveal(state.typed)}
        onRate={session.rate}
      />
    ) : null;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3 md:gap-x-5">
          <Button
            size="sm"
            variant="ghost"
            label={t("exit")}
            icon={<Icon icon={X} size="sm" />}
            onClick={() => (state.answered > 0 ? setConfirming(true) : leave())}
          />
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 flex-1">
              <ProgressBar
                label={t("progressLabel")}
                isLabelHidden
                value={session.total ? (session.done / session.total) * 100 : 0}
              />
            </div>
            <p className="shrink-0 text-sm font-medium tabular-nums">
              {t("progress", { done: session.done, total: session.total })}
            </p>
          </div>
          <IconButton
            label={t("undoHint")}
            icon={<Icon icon={RotateCcw} size="sm" />}
            isDisabled={!state.last}
            onClick={session.undo}
          />
          <p
            aria-label={t("counters")}
            className="col-span-3 flex min-w-0 flex-wrap gap-x-4 text-xs text-fg-muted md:col-span-1 md:col-start-2"
          >
            <span>{t("counterNew", { count: session.counts.new })}</span>
            <span>{t("counterLearning", { count: session.counts.learning })}</span>
            <span>{t("counterReview", { count: session.counts.review })}</span>
            {session.requeued > 0 ? <span>{t("counterRepeat", { count: session.requeued })}</span> : null}
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pt-4 pb-40 md:py-8 lg:pt-16">
        {session.summary ? (
          <div className="mx-auto w-full max-w-2xl">
            <ReviewSummary
              summary={session.summary}
              moreToday={session.moreToday}
              canUndo={Boolean(state.last)}
              onContinue={session.nextBatch}
              onUndo={session.undo}
              homeHref={homeHref}
            />
          </div>
        ) : session.empty || !card || !kind || !previews ? (
          <EmptyState
            title={t("empty.title")}
            description={t("empty.note")}
            actions={<Button variant="primary" label={t("empty.back")} href={homeHref} />}
          />
        ) : (
          <>
            {card.sentence ? (
              <SentenceCardFace
                key={`${card.id}:${state.serial}`}
                card={card}
                revealed={state.revealed}
                outcome={state.outcome}
                canSpeak={canSpeak}
                attempts={
                  preview
                    ? sentenceAttempts(
                        preview.model,
                        preview.learnerIdentity.id,
                        card.sentence.videoId,
                        card.sentence.textKey,
                      )
                    : []
                }
                now={session.now}
                actions={actions}
                onAnswered={session.answerSentence}
              />
            ) : (
              <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
                <ReviewCardFace
                  key={`${card.id}:${state.serial}`}
                  card={card}
                  kind={kind}
                  revealed={state.revealed}
                  canSpeak={canSpeak}
                  typed={state.typed}
                  typedRight={state.typedRight}
                  onTyped={session.setTyped}
                  onSubmitTyped={() => session.reveal(state.typed)}
                  links={links}
                />
                <div className={SESSION_ACTIONS_CLASSES}>{actions}</div>
              </div>
            )}
            {state.error ? (
              <p role="alert" className="rounded-control bg-warning-subtle p-3 text-sm">
                {t(`errors.${videoLessonErrorKey(state.error)}`)}
              </p>
            ) : null}
            <p className="hidden text-center text-xs text-fg-muted md:block">
              {card.sentence ? tSentence("shortcuts") : t("shortcuts")}
            </p>
          </>
        )}
      </main>

      <AlertDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title={t("exitTitle")}
        description={t("exitNote", { count: state.answered })}
        actionLabel={t("exitLeave")}
        cancelLabel={t("exitStay")}
        onAction={() => {
          setConfirming(false);
          leave();
        }}
      />
    </div>
  );
}
