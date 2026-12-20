import { DefaultScheduler, Rating, State, type Grade } from "ts-fsrs";
import { FSRS_SETTINGS, REVIEW_RATINGS, REVIEW_STATES } from "./review.constants";
import type { CardSchedule, ReviewRating, ReviewState } from "./review.types";

/**
 * FSRS through `ts-fsrs`. Only the review session imports this file, so the library lands in that
 * route's chunk and not in the review home. The backend will schedule on its own later (TL-184);
 * this keeps the same parameters so the intervals a learner sees do not jump on the day it does.
 */
export type FsrsScheduler = Awaited<ReturnType<typeof createScheduler>>;

function createScheduler() {
  return DefaultScheduler({
    version: "FSRS-6",
    desiredRetention: FSRS_SETTINGS.RETENTION,
    enableShortTerm: true,
    learningSteps: [...FSRS_SETTINGS.LEARNING_STEPS],
    relearningSteps: [...FSRS_SETTINGS.RELEARNING_STEPS],
    // Fuzz would make the interval on a button differ from the one that is applied.
    enableFuzz: false,
    maximumInterval: FSRS_SETTINGS.MAXIMUM_INTERVAL_DAYS,
  });
}

let shared: ReturnType<typeof createScheduler> | null = null;
export function getScheduler(): ReturnType<typeof createScheduler> {
  shared ??= createScheduler();
  return shared;
}

const GRADES: Record<ReviewRating, Grade> = {
  [REVIEW_RATINGS.AGAIN]: Rating.Again,
  [REVIEW_RATINGS.HARD]: Rating.Hard,
  [REVIEW_RATINGS.GOOD]: Rating.Good,
  [REVIEW_RATINGS.EASY]: Rating.Easy,
};

const TO_FSRS_STATE: Record<Exclude<ReviewState, "suspended">, State> = {
  [REVIEW_STATES.NEW]: State.New,
  [REVIEW_STATES.LEARNING]: State.Learning,
  [REVIEW_STATES.REVIEW]: State.Review,
  [REVIEW_STATES.RELEARNING]: State.Relearning,
};

function fromFsrsState(state: State): ReviewState {
  switch (state) {
    case State.Learning:
      return REVIEW_STATES.LEARNING;
    case State.Review:
      return REVIEW_STATES.REVIEW;
    case State.Relearning:
      return REVIEW_STATES.RELEARNING;
    default:
      return REVIEW_STATES.NEW;
  }
}

function toFsrsCard(scheduler: FsrsScheduler, schedule: CardSchedule, now: Date) {
  const state = schedule.state === REVIEW_STATES.SUSPENDED ? REVIEW_STATES.NEW : schedule.state;
  return {
    ...scheduler.newCard({ now }),
    state: TO_FSRS_STATE[state],
    scheduleStatus: state === REVIEW_STATES.RELEARNING ? REVIEW_STATES.LEARNING : state,
    stability: schedule.stability,
    difficulty: schedule.difficulty,
    dueAt: new Date(schedule.due),
    lastReviewAt: schedule.lastReviewedAt ? new Date(schedule.lastReviewedAt) : null,
    reps: schedule.reps,
    lapses: schedule.lapses,
    scheduledDays: schedule.scheduledDays,
    learningStep: schedule.learningStep,
  };
}

/** What the card looks like after one answer, at the moment `now`. */
export function scheduleAnswer(
  scheduler: FsrsScheduler,
  schedule: CardSchedule,
  rating: ReviewRating,
  now: string,
): CardSchedule {
  const at = new Date(now);
  const { card } = scheduler.review({
    card: toFsrsCard(scheduler, schedule, at),
    grade: GRADES[rating],
    now: at,
  });
  return {
    state: fromFsrsState(card.state),
    due: card.dueAt.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    lastReviewedAt: now,
    learningStep: card.learningStep,
    scheduledDays: card.scheduledDays,
  };
}

/** The four buttons' next schedules, computed before any is pressed. */
export function previewAnswers(
  scheduler: FsrsScheduler,
  schedule: CardSchedule,
  now: string,
): Record<ReviewRating, CardSchedule> {
  return {
    [REVIEW_RATINGS.AGAIN]: scheduleAnswer(scheduler, schedule, REVIEW_RATINGS.AGAIN, now),
    [REVIEW_RATINGS.HARD]: scheduleAnswer(scheduler, schedule, REVIEW_RATINGS.HARD, now),
    [REVIEW_RATINGS.GOOD]: scheduleAnswer(scheduler, schedule, REVIEW_RATINGS.GOOD, now),
    [REVIEW_RATINGS.EASY]: scheduleAnswer(scheduler, schedule, REVIEW_RATINGS.EASY, now),
  };
}
