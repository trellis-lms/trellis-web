"use client";

import { useId, useState } from "react";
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
import type { ReviewCard, ReviewRating } from "@/entities/learning/review/review.types";
import { previewAnswers, type FsrsScheduler } from "@/entities/learning/review/reviewScheduler";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { MAX_ANSWER_MS } from "./reviewSession.constants";

type SessionState = {
  /** Card ids still to ask, the first being the one on screen. A card in learning comes back at the end. */
  queue: string[];
  answered: number;
  /** Client ids of this batch's answers, for the summary. */
  logIds: string[];
  serial: number;
  revealed: boolean;
  typed: string;
  typedRight: boolean | null;
  shownAt: number;
  last: { clientReviewId: string; queueBefore: string[] } | null;
  error: InstructorError | null;
};

function freshState(queue: string[], serial: number): SessionState {
  return {
    queue,
    answered: 0,
    logIds: [],
    serial,
    revealed: false,
    typed: "",
    typedRight: null,
    shownAt: Date.now(),
    last: null,
    error: null,
  };
}

/**
 * One review session: which card is on screen, what answering does and how it is taken back. The
 * answer is scheduled here (the scheduler is only loaded for this page) and recorded through the
 * preview store, which keeps it idempotent by the client id.
 */
export function useReviewSession(scheduler: FsrsScheduler, deckId: string | null) {
  const preview = useInstructorPreview();
  const sessionId = useId();
  const learnerId = preview.learnerIdentity.id;
  const now = preview.classNow;
  const zone = viewerTimeZone();
  const [state, setState] = useState(() =>
    freshState(
      buildQueue(preview.model, learnerId, now, { deckId, zone }).map((card) => card.id),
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

  function reveal(typed?: string) {
    if (!card || state.revealed) return;
    setState({
      ...state,
      revealed: true,
      typed: typed ?? state.typed,
      typedRight: typed?.trim() ? isTypedAnswerRight(typed, card) : null,
    });
  }

  function setTyped(typed: string) {
    setState((previous) => ({ ...previous, typed }));
  }

  function rate(rating: ReviewRating) {
    if (!card || !previews || !state.revealed) return;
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
      answered: state.answered + 1,
      logIds: [...state.logIds, clientReviewId],
      serial: state.serial + 1,
      revealed: false,
      typed: "",
      typedRight: null,
      shownAt: Date.now(),
      last: { clientReviewId, queueBefore: state.queue },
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
      answered: state.answered - 1,
      logIds: state.logIds.filter((id) => id !== state.last?.clientReviewId),
      revealed: false,
      typed: "",
      typedRight: null,
      shownAt: Date.now(),
      last: null,
      error: null,
    });
  }

  /** The next batch of the same deck, after the summary. */
  function nextBatch() {
    setState(
      freshState(
        buildQueue(preview.model, learnerId, now, { deckId, zone }).map((next) => next.id),
        state.serial,
      ),
    );
  }

  return {
    state,
    card,
    previews,
    counts: queueCounts(remaining),
    total: state.answered + state.queue.length,
    finished,
    empty: state.queue.length === 0 && state.answered === 0,
    summary: finished ? batchSummary(batchLogs, preview.model, learnerId, now, zone) : null,
    moreToday: finished ? dayQueue(preview.model, learnerId, now, { deckId, zone }).length : 0,
    reveal,
    setTyped,
    rate,
    undo,
    nextBatch,
    now,
    notFound: state.error === INSTRUCTOR_ERRORS.NOT_FOUND,
  };
}
