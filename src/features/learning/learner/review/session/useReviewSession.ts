"use client";

import { useState } from "react";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import {
  LEARN_AHEAD_MINUTES,
  MS_PER_MINUTE,
  REVIEW_STATES,
} from "@/entities/learning/review/review.constants";
import { scheduleOf } from "@/entities/learning/review/review.preview";
import {
  batchSummary,
  buildQueue,
  dayQueue,
  findReviewCard,
  isTypedAnswerRight,
  queueCounts,
} from "@/entities/learning/review/review.selectors";
import type { ReviewCard, ReviewRating, WordTopic } from "@/entities/learning/review/review.types";
import { previewAnswers, type FsrsScheduler } from "@/entities/learning/review/reviewScheduler";
import { EXERCISE_CONTEXTS } from "@/entities/learning/videoPractice/videoPractice.constants";
import { cardSentenceOf } from "@/entities/learning/videoPractice/videoPractice.selectors";
import type { ExerciseOutcome, ExerciseResult } from "@/entities/learning/videoPractice/videoPractice.types";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { randomId } from "@/shared/lib/id";
import { MAX_ANSWER_MS, RATING_ORDER, sentenceRatings } from "./reviewSession.constants";

const SESSION_PREFIX = "review-";

type SessionState = {
  /** Card ids still to ask, the first being the one on screen. A card in learning comes back at the end. */
  queue: string[];
  /** The distinct cards the batch started with: the total of the progress bar, which a repeat never grows. */
  batch: string[];
  /** Answers after which a card came back into the same batch (rated "Lại" or still in a learning step). */
  requeued: number;
  answered: number;
  /** Client ids of this batch's answers, for the summary. */
  logIds: string[];
  serial: number;
  revealed: boolean;
  typed: string;
  typedRight: boolean | null;
  /** How the exercise of a sentence card went; null for a word, and when the answer was only looked at. */
  outcome: ExerciseOutcome | null;
  shownAt: number;
  last: { clientReviewId: string; queueBefore: string[]; cameBack: boolean } | null;
  error: InstructorError | null;
};

function freshState(queue: string[], serial: number): SessionState {
  return {
    queue,
    batch: queue,
    requeued: 0,
    answered: 0,
    logIds: [],
    serial,
    revealed: false,
    typed: "",
    typedRight: null,
    outcome: null,
    shownAt: Date.now(),
    last: null,
    error: null,
  };
}

/** What the session asks: everything, one deck or one topic (of one language), and whether it goes past today's new words. */
export type SessionScope = {
  deckId: string | null;
  topic: WordTopic | null;
  language: string | null;
  extraNew: boolean;
};

const WHOLE_DAY: SessionScope = { deckId: null, topic: null, language: null, extraNew: false };

function isScoped(scope: SessionScope): boolean {
  return Boolean(scope.deckId || scope.topic || scope.language);
}

/**
 * One review session: which card is on screen, what answering does and how it is taken back. The
 * answer is scheduled here (the scheduler is only loaded for this page) and recorded through the
 * preview store, which keeps it idempotent by the client id.
 */
export function useReviewSession(scheduler: FsrsScheduler, scope: SessionScope) {
  const preview = useInstructorPreview();
  // Random, not useId: that repeats on the next visit, and a repeated client id reads as a retry.
  const [sessionId] = useState(() => randomId(SESSION_PREFIX));
  const learnerId = preview.learnerIdentity.id;
  const now = preview.classNow;
  const zone = viewerTimeZone();
  const [state, setState] = useState(() =>
    freshState(
      buildQueue(preview.model, learnerId, now, { ...scope, zone }).map((card) => card.id),
      0,
    ),
  );

  const card: ReviewCard | undefined = state.queue[0]
    ? findReviewCard(preview.model, learnerId, state.queue[0])
    : undefined;
  const remaining = state.queue.flatMap((id) => findReviewCard(preview.model, learnerId, id) ?? []);
  const previews = card ? previewAnswers(scheduler, scheduleOf(card), now) : null;
  const finished = state.queue.length === 0 && state.answered > 0;
  const batchLogs = preview.model.reviewLogs.filter((log) => state.logIds.includes(log.clientReviewId));

  const ratings = card?.sentence ? sentenceRatings(state.outcome) : RATING_ORDER;

  function reveal(typed?: string) {
    if (!card || state.revealed) return;
    setState({
      ...state,
      revealed: true,
      typed: typed ?? state.typed,
      typedRight: typed?.trim() ? isTypedAnswerRight(typed, card) : null,
    });
  }

  /** Checks a sentence card: the exercise is recorded, and what it came to limits the rating. */
  function answerSentence(result: ExerciseResult) {
    if (!card?.sentence || state.revealed) return;
    const { videoTitle, transcriptId, isSpokenInVideo, ...ref } = card.sentence;
    const recorded = preview.recordExercise({
      id: `${sessionId}:${state.serial}`,
      sentence: {
        ...cardSentenceOf(card),
        ref,
        videoTitle,
        transcriptId,
        isSpokenInVideo,
        translation: card.meaning,
      },
      context: EXERCISE_CONTEXTS.REVIEW,
      result,
    });
    if (!recorded.ok) {
      setState({ ...state, error: recorded.error });
      return;
    }
    setState({ ...state, revealed: true, outcome: result.outcome, error: null });
  }

  function setTyped(typed: string) {
    setState((previous) => ({ ...previous, typed }));
  }

  function rate(rating: ReviewRating) {
    if (!card || !previews || !state.revealed || !ratings.includes(rating)) return;
    const after = previews[rating];
    const clientReviewId = `${sessionId}:${state.serial}`;
    const result = preview.answerReview({
      cardId: card.id,
      clientReviewId,
      rating,
      expectedRevision: card.revision,
      durationMs: Math.min(Date.now() - state.shownAt, MAX_ANSWER_MS),
      after,
    });
    if (!result.ok) {
      setState({ ...state, error: result.error });
      return;
    }
    const rest = state.queue.slice(1);
    const comesBack =
      (after.state === REVIEW_STATES.LEARNING || after.state === REVIEW_STATES.RELEARNING) &&
      Date.parse(after.due) - Date.parse(now) <= LEARN_AHEAD_MINUTES * MS_PER_MINUTE;
    setState({
      ...state,
      queue: comesBack ? [...rest, card.id] : rest,
      requeued: state.requeued + (comesBack ? 1 : 0),
      answered: state.answered + 1,
      logIds: [...state.logIds, clientReviewId],
      serial: state.serial + 1,
      revealed: false,
      typed: "",
      typedRight: null,
      outcome: null,
      shownAt: Date.now(),
      last: { clientReviewId, queueBefore: state.queue, cameBack: comesBack },
      error: null,
    });
  }

  function undo() {
    if (!state.last) return;
    const result = preview.undoReview(state.last.clientReviewId);
    if (!result.ok) {
      setState({ ...state, error: result.error, last: null });
      return;
    }
    setState({
      ...state,
      queue: state.last.queueBefore,
      requeued: state.requeued - (state.last.cameBack ? 1 : 0),
      answered: state.answered - 1,
      logIds: state.logIds.filter((id) => id !== state.last?.clientReviewId),
      revealed: false,
      typed: "",
      typedRight: null,
      outcome: null,
      shownAt: Date.now(),
      last: null,
      error: null,
    });
  }

  /** The next batch of the same deck or topic, after the summary. */
  function nextBatch() {
    setState(
      freshState(
        buildQueue(preview.model, learnerId, now, { ...scope, zone }).map((next) => next.id),
        state.serial,
      ),
    );
  }

  return {
    state,
    card,
    previews,
    ratings,
    answerSentence,
    counts: queueCounts(remaining),
    // Distinct cards of the batch that are finished: a card that came back counts once, when it leaves.
    done: state.batch.filter((id) => !state.queue.includes(id)).length,
    total: state.batch.length,
    requeued: state.requeued,
    finished,
    empty: state.queue.length === 0 && state.answered === 0,
    summary: finished ? batchSummary(batchLogs, preview.model, learnerId, now, zone) : null,
    moreToday: finished
      ? dayQueue(preview.model, learnerId, now, { ...scope, extraNew: false, zone }).length
      : 0,
    // A topic or deck that is done for today hands on to the rest of the day, never to extra new words.
    moreElsewhere:
      state.queue.length === 0 && isScoped(scope)
        ? dayQueue(preview.model, learnerId, now, { ...WHOLE_DAY, zone }).length
        : 0,
    reveal,
    setTyped,
    rate,
    undo,
    nextBatch,
    now,
    notFound: state.error === INSTRUCTOR_ERRORS.NOT_FOUND,
  };
}
