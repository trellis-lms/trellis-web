"use client";

import { Suspense, use, useState } from "react";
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
import { getScheduler, type FsrsScheduler } from "@/entities/learning/review/reviewScheduler";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useRouter } from "@/i18n/navigation";
import {
  LEARNING_ROUTES,
  REVIEW_DECK_PARAM,
  REVIEW_MORE_NEW,
  REVIEW_MORE_PARAM,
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
import { RATING_KEYS, KEYS } from "./reviewSession.constants";
import { useReviewSession } from "./useReviewSession";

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
  const t = useTranslations("learnerReview.session");
  const router = useRouter();
  const params = useSearchParams();
  const deckId = params.get(REVIEW_DECK_PARAM);
  const extraNew = params.get(REVIEW_MORE_PARAM) === REVIEW_MORE_NEW;
  const canSpeak = useSpeechSupport();
  const session = useReviewSession(scheduler, deckId, extraNew);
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
    } else if (event.key === KEYS.REVEAL && !typing && !current.state.revealed) {
      event.preventDefault();
      current.reveal();
    } else if (!typing && current.state.revealed && key in RATING_KEYS) {
      const rating = RATING_KEYS[key];
      if (rating) current.rate(rating);
    }
  });

  function leave() {
    stopSpeaking();
    router.push(LEARNING_ROUTES.review);
  }

  const kind = card ? cardKindFor(card, canSpeak) : null;
  const links =
    card && preview
      ? card.sources.flatMap(
          (source) => sourceLinkOf(preview.model, preview.learnerIdentity.id, source) ?? [],
        )
      : [];

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              size="sm"
              variant="ghost"
              label={t("exit")}
              icon={<Icon icon={X} size="sm" />}
              onClick={() => (state.answered > 0 ? setConfirming(true) : leave())}
            />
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
            <IconButton
              label={t("undoHint")}
              icon={<Icon icon={RotateCcw} size="sm" />}
              isDisabled={!state.last}
              onClick={session.undo}
            />
          </div>
          <p aria-label={t("counters")} className="flex flex-wrap gap-x-4 text-xs text-fg-muted">
            <span>{t("counterNew", { count: session.counts.new })}</span>
            <span>{t("counterLearning", { count: session.counts.learning })}</span>
            <span>{t("counterReview", { count: session.counts.review })}</span>
            {session.requeued > 0 ? <span>{t("counterRepeat", { count: session.requeued })}</span> : null}
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 pb-40 md:pb-8">
        {session.summary ? (
          <ReviewSummary
            summary={session.summary}
            moreToday={session.moreToday}
            canUndo={Boolean(state.last)}
            onContinue={session.nextBatch}
            onUndo={session.undo}
            homeHref={LEARNING_ROUTES.review}
          />
        ) : session.empty || !card || !kind || !previews ? (
          <EmptyState
            title={t("empty.title")}
            description={t("empty.note")}
            actions={<Button variant="primary" label={t("empty.back")} href={LEARNING_ROUTES.review} />}
          />
        ) : (
          <>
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
            {state.error ? (
              <p role="alert" className="rounded-control bg-warning-subtle p-3 text-sm">
                {t(`errors.${videoLessonErrorKey(state.error)}`)}
              </p>
            ) : null}
            <p className="hidden text-center text-xs text-fg-muted md:block">{t("shortcuts")}</p>
          </>
        )}
      </main>

      {card && kind && previews && !session.summary ? (
        <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-surface p-3 md:static md:border-0 md:bg-transparent md:p-0">
          <div className="mx-auto w-full max-w-2xl md:px-4 md:pb-8">
            <ReviewRatingBar
              revealed={state.revealed}
              previews={previews}
              now={session.now}
              onReveal={() => session.reveal(state.typed)}
              onRate={session.rate}
            />
          </div>
        </footer>
      ) : null}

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
