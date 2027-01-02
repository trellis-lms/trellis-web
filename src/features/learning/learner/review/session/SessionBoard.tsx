"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { genericErrorKey } from "@/entities/instructor/model/instructor.errors";
import { cardKindFor } from "@/entities/learning/review/review.selectors";
import type { ReviewCard } from "@/entities/learning/review/review.types";
import type { ExerciseAttempt } from "@/entities/learning/videoPractice/videoPractice.types";
import { GamePanel } from "@/features/learning/shared/games/GamePanel";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS, PANEL_LOOK } from "@/features/learning/shared/games/panelLook";
import { useRouter } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useLatest } from "@/shared/hooks/useLatest";
import { useSpeechSupport } from "@/shared/hooks/useSpeechSupport";
import { stopSpeaking } from "@/shared/lib/speech";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { CircleCheck, RotateCcw } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { useWindowKeys } from "./useWindowKeys";
import { ReviewCardFace } from "./ReviewCardFace";
import { ReviewRatingBar } from "./ReviewRatingBar";
import { ReviewSummary } from "./ReviewSummary";
import { RATING_KEYS, KEYS, SESSION_ACTIONS_CLASSES } from "./reviewSession.constants";
import type { SessionModel } from "./reviewSession.types";

// Only sentence cards need the exercises, and many sessions are words alone.
const SentenceCardFace = dynamic(() => import("./SentenceCardFace").then((mod) => mod.SentenceCardFace), {
  ssr: false,
  loading: () => <CardSkeleton />,
});

export function CardSkeleton() {
  const t = useTranslations("learnerReview");
  return <Skeleton className="h-72 w-full rounded-card" aria-label={t("loading")} />;
}

type Props = {
  session: SessionModel;
  /** The deck, topic or "today" the session runs on. */
  title: string;
  homeHref: string;
  homeLabel: string;
  /** Where the card's sentences can be watched again. */
  linksOf: (card: ReviewCard) => readonly string[];
  /** Earlier answers to a sentence card, which pick its exercise. */
  attemptsOf: (card: ReviewCard) => readonly ExerciseAttempt[];
};

/**
 * One card at a time, the answer on Space, the rating on 1–4, the last answer back on Z. It draws
 * whatever session it is given; the sample store and the backend each make their own.
 */
export function SessionBoard({ session, title, homeHref, homeLabel, linksOf, attemptsOf }: Props) {
  const t = useTranslations("learnerReview.session"),
    tSentence = useTranslations("learnerReview.sentence");
  const router = useRouter();
  const canSpeak = useSpeechSupport();
  const { state, card, previews } = session;
  const latest = useLatest(session);

  useWindowKeys((event) => {
    const current = latest.current;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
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

  const kind = card ? cardKindFor(card, canSpeak) : null;
  const links = card ? linksOf(card) : [];

  const actions =
    card && previews ? (
      <ReviewRatingBar
        revealed={state.revealed}
        previews={previews}
        now={session.now}
        ratings={session.ratings}
        isRevealSecondary={card.sentence !== null}
        isRevealing={session.isChecking}
        onReveal={() => session.reveal(state.typed)}
        onRate={session.rate}
      />
    ) : null;

  const progress = (
    <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-fg-muted">
          {t("progress", { done: session.done, total: session.total })}
        </span>
        <Button
          size="sm"
          variant="ghost"
          label={t("undo")}
          tooltip={t("undoHint")}
          icon={<Icon icon={RotateCcw} size="sm" />}
          isDisabled={!state.last}
          onClick={session.undo}
        />
      </div>
      <ProgressBar
        label={t("progressLabel")}
        isLabelHidden
        variant="success"
        value={session.done}
        max={Math.max(session.total, 1)}
      />
    </div>
  );

  let board;
  if (session.summary)
    board = (
      <ReviewSummary
        summary={session.summary}
        moreToday={session.moreToday}
        moreElsewhere={session.moreElsewhere}
        wholeDayHref={LEARNING_ROUTES.reviewSession()}
        canUndo={Boolean(state.last)}
        onContinue={session.nextBatch}
        onUndo={session.undo}
        homeHref={homeHref}
        homeLabel={homeLabel}
      />
    );
  else if (session.failure) board = <ErrorState {...session.failure} />;
  else if (session.isBusy && !card) board = <CardSkeleton />;
  else if (session.empty || !card || !kind || !previews)
    board = (
      <div className={cn("rounded-card border px-5 py-10", BOARD_CARD_CLASS, BOARD_CARD_BORDER)}>
        <EmptyState
          icon={<Icon icon={CircleCheck} size="lg" />}
          title={t("empty.title")}
          description={session.moreElsewhere > 0 ? t("empty.scopedNote") : t("empty.note")}
          actions={
            <>
              {session.moreElsewhere > 0 ? (
                <Button
                  variant="primary"
                  label={t("summary.continueDay", { count: session.moreElsewhere })}
                  href={LEARNING_ROUTES.reviewSession()}
                />
              ) : null}
              <Button
                variant={session.moreElsewhere > 0 ? "secondary" : "primary"}
                label={homeLabel}
                href={homeHref}
              />
            </>
          }
        />
      </div>
    );
  else
    board = (
      <>
        {progress}
        {card.sentence ? (
          <SentenceCardFace
            key={`${card.id}:${state.serial}`}
            card={card}
            revealed={state.revealed}
            outcome={state.outcome}
            canSpeak={canSpeak}
            attempts={attemptsOf(card)}
            now={session.now}
            actions={actions}
            check={session.checkSentence}
            onAnswered={session.answerSentence}
          />
        ) : (
          <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-4">
            <ReviewCardFace
              key={`${card.id}:${state.serial}`}
              card={card}
              kind={kind}
              number={session.done + 1}
              revealed={state.revealed}
              canSpeak={canSpeak}
              typed={state.typed}
              typedResult={state.typedResult}
              onTyped={session.setTyped}
              isChecking={session.isChecking}
              onReveal={() => session.reveal(state.typed)}
              links={links}
            />
            <div className={SESSION_ACTIONS_CLASSES}>{actions}</div>
          </div>
        )}
        <p className="hidden text-center text-xs text-fg-muted md:block">
          {card.sentence ? tSentence("shortcuts") : t("shortcuts")}
        </p>
      </>
    );

  return (
    // The phone's answer bar is fixed to the bottom, so the page leaves room for it.
    <div className="min-w-0 pb-24 md:pb-0">
      <GamePanel
        isPage
        fillsHeight
        look={PANEL_LOOK.CARDS}
        title={title}
        note={session.total ? t("cardCount", { count: session.total }) : undefined}
        closeLabel={t("leave")}
        onClose={() => {
          stopSpeaking();
          router.push(homeHref);
        }}
      >
        {board}
        {state.error || session.notice ? (
          <p role="alert" className="mx-auto w-full max-w-2xl rounded-control bg-warning-subtle p-3 text-sm">
            {state.error ? t(`errors.${genericErrorKey(state.error)}`) : session.notice}
          </p>
        ) : null}
      </GamePanel>
    </div>
  );
}
