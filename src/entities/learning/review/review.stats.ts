import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import {
  DECK_KINDS,
  DEFAULT_ANSWER_SECONDS,
  MATURE_INTERVAL_DAYS,
  OWN_DECK_ID,
  RETENTION_DAYS,
  REVIEW_RATINGS,
  REVIEW_STATES,
  STATE_BUCKETS,
  WEEKDAYS_PER_WEEK,
} from "./review.constants";
import {
  addDays,
  dayQueue,
  daysBetween,
  effectiveDue,
  isBuried,
  cardDeckIds,
  learnerCards,
  learnerLogs,
  queueCounts,
  streakDays,
  studyDayOf,
  studyDayStart,
} from "./review.selectors";
import type {
  DeckKind,
  ReviewCard,
  ReviewDeck,
  ReviewLog,
  ReviewOverview,
  ReviewStore,
  StateBucket,
} from "./review.types";

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MONTH_KEY_LENGTH = 7;
const DAY_OF_MONTH_FIRST = "01";

const ACTIVE: ReadonlySet<string> = new Set([
  REVIEW_STATES.LEARNING,
  REVIEW_STATES.REVIEW,
  REVIEW_STATES.RELEARNING,
]);

/** The group a card falls in on the home's stacked bar. */
export function cardBucket(card: ReviewCard): StateBucket {
  switch (card.state) {
    case REVIEW_STATES.NEW:
      return STATE_BUCKETS.NEW;
    case REVIEW_STATES.SUSPENDED:
      return STATE_BUCKETS.SUSPENDED;
    case REVIEW_STATES.LEARNING:
    case REVIEW_STATES.RELEARNING:
      return STATE_BUCKETS.LEARNING;
    case REVIEW_STATES.REVIEW:
      return card.scheduledDays >= MATURE_INTERVAL_DAYS ? STATE_BUCKETS.MATURE : STATE_BUCKETS.YOUNG;
  }
}

export function bucketCounts(cards: readonly ReviewCard[]): Record<StateBucket, number> {
  const counts: Record<StateBucket, number> = {
    [STATE_BUCKETS.NEW]: 0,
    [STATE_BUCKETS.LEARNING]: 0,
    [STATE_BUCKETS.YOUNG]: 0,
    [STATE_BUCKETS.MATURE]: 0,
    [STATE_BUCKETS.SUSPENDED]: 0,
  };
  for (const card of cards) counts[cardBucket(card)] += 1;
  return counts;
}

/** Share of answers on review cards rated good or easy over the last `RETENTION_DAYS` study days; null with none. */
export function retentionOf(
  store: ReviewStore,
  learnerId: string,
  now: string,
  zone: string = viewerTimeZone(),
): number | null {
  const first = addDays(studyDayOf(now, zone), -(RETENTION_DAYS - 1));
  const answers = learnerLogs(store, learnerId).filter(
    (log) => log.stateBefore === REVIEW_STATES.REVIEW && studyDayOf(log.reviewedAt, zone) >= first,
  );
  if (!answers.length) return null;
  const known = answers.filter(
    (log) => log.rating === REVIEW_RATINGS.GOOD || log.rating === REVIEW_RATINGS.EASY,
  );
  return known.length / answers.length;
}

/** The learner's median time per answer, in seconds. */
export function medianAnswerSeconds(logs: readonly ReviewLog[]): number {
  if (!logs.length) return DEFAULT_ANSWER_SECONDS;
  const sorted = logs.map((log) => log.durationMs).toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 ? sorted[middle] : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
  return (value ?? 0) / MS_PER_SECOND;
}

export function estimateMinutes(count: number, logs: readonly ReviewLog[]): number {
  if (!count) return 0;
  return Math.max(1, Math.ceil((count * medianAnswerSeconds(logs)) / SECONDS_PER_MINUTE));
}

/** The next time a scheduled card comes due after now (a buried card counts from the end of its burial). */
export function nextDueOf(store: ReviewStore, learnerId: string, now: string): string | null {
  const upcoming = learnerCards(store, learnerId)
    .filter((card) => ACTIVE.has(card.state))
    .map(effectiveDue)
    .filter((due) => due > now)
    .toSorted();
  return upcoming[0] ?? null;
}

export function reviewOverview(
  store: ReviewStore,
  learnerId: string,
  now: string,
  zone: string = viewerTimeZone(),
): ReviewOverview {
  const queue = dayQueue(store, learnerId, now, { zone });
  const counts = queueCounts(queue);
  const cards = learnerCards(store, learnerId);
  const due = counts.learning + counts.review;
  return {
    due,
    fresh: counts.new,
    minutes: estimateMinutes(queue.length, learnerLogs(store, learnerId)),
    streak: streakDays(store, learnerId, now, zone),
    retention: retentionOf(store, learnerId, now, zone),
    buckets: bucketCounts(cards),
    total: cards.length,
    nextDue: nextDueOf(store, learnerId, now),
  };
}

const DECK_ORDER: Readonly<Record<DeckKind, number>> = {
  [DECK_KINDS.LESSON]: 0,
  [DECK_KINDS.EXAM]: 1,
  [DECK_KINDS.OWN]: 2,
  [DECK_KINDS.VIDEO]: 3,
};

/** Every deck the learner has cards in: video lessons first, then exams (each by title), the learner's own words, and one per video of theirs last. */
export function reviewDecks(
  store: ReviewStore & {
    videoLessons: readonly { id: string; title: string }[];
    standaloneAssessments: readonly { id: string; revisions: readonly { title: string }[] }[];
  },
  learnerId: string,
  now: string,
  zone: string = viewerTimeZone(),
): ReviewDeck[] {
  const dayEnd = studyDayStart(addDays(studyDayOf(now, zone), 1), zone);
  const decks = new Map<string, ReviewDeck>();
  for (const card of learnerCards(store, learnerId)) {
    // A card sits in its home deck and in every exam deck it has a source from, so an exam whose terms
    // all joined existing cards still has its deck.
    for (const deckId of cardDeckIds(card)) {
      const lesson = store.videoLessons.find((item) => item.id === deckId);
      const exam = store.standaloneAssessments.find((item) => item.id === deckId);
      const examTitle = exam?.revisions.at(-1)?.title;
      const kind =
        deckId === OWN_DECK_ID
          ? DECK_KINDS.OWN
          : deckId === card.deckId && card.sentence
            ? DECK_KINDS.VIDEO
            : lesson
              ? DECK_KINDS.LESSON
              : examTitle !== undefined
                ? DECK_KINDS.EXAM
                : DECK_KINDS.OWN;
      // A source's exam that no longer exists makes no deck; only a home deck may fall back to "own".
      if (deckId !== card.deckId && kind !== DECK_KINDS.EXAM) continue;
      const deck = decks.get(deckId) ?? {
        id: deckId,
        kind,
        title:
          kind === DECK_KINDS.VIDEO
            ? (card.sentence?.videoTitle ?? null)
            : (lesson?.title ?? (kind === DECK_KINDS.EXAM ? (examTitle ?? null) : null)),
        due: 0,
        fresh: 0,
        total: 0,
      };
      deck.total += 1;
      if (card.state === REVIEW_STATES.NEW && !isBuried(card, now)) deck.fresh += 1;
      else if (ACTIVE.has(card.state) && effectiveDue(card) < dayEnd) deck.due += 1;
      decks.set(deckId, deck);
    }
  }
  return [...decks.values()].toSorted(
    (a, b) => DECK_ORDER[a.kind] - DECK_ORDER[b.kind] || (a.title ?? "").localeCompare(b.title ?? ""),
  );
}

// --- Calendar months -----------------------------------------------------------------------------

export function monthOf(day: string): string {
  return day.slice(0, MONTH_KEY_LENGTH);
}

export function shiftMonth(month: string, delta: number): string {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, MONTH_KEY_LENGTH);
}

export function monthBounds(month: string): { first: string; last: string } {
  const first = `${month}-${DAY_OF_MONTH_FIRST}`;
  return { first, last: addDays(`${shiftMonth(month, 1)}-${DAY_OF_MONTH_FIRST}`, -1) };
}

/** The month as weeks of seven cells, Monday first; a cell outside the month is null. */
export function monthWeeks(month: string): (string | null)[][] {
  const { first, last } = monthBounds(month);
  const [year = 0, number = 1] = month.split("-").map(Number);
  // Date.getUTCDay: Sunday is 0, so Monday-first shifts it by one.
  const lead =
    (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + WEEKDAYS_PER_WEEK - 1) % WEEKDAYS_PER_WEEK;
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...daysBetween(first, last)];
  while (cells.length % WEEKDAYS_PER_WEEK) cells.push(null);
  return Array.from({ length: cells.length / WEEKDAYS_PER_WEEK }, (_, week) =>
    cells.slice(week * WEEKDAYS_PER_WEEK, (week + 1) * WEEKDAYS_PER_WEEK),
  );
}

/** The answers given on one past study day, newest first. */
export function answersOnDay(
  store: ReviewStore,
  learnerId: string,
  day: string,
  zone: string = viewerTimeZone(),
): ReviewLog[] {
  return learnerLogs(store, learnerId)
    .filter((log) => studyDayOf(log.reviewedAt, zone) === day)
    .toSorted((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
}

/** The cards that fall due on one study day; today also holds what is overdue. */
export function cardsDueOnDay(
  store: ReviewStore,
  learnerId: string,
  day: string,
  now: string,
  zone: string = viewerTimeZone(),
): ReviewCard[] {
  const today = studyDayOf(now, zone);
  return learnerCards(store, learnerId)
    .filter((card) => {
      if (!ACTIVE.has(card.state)) return false;
      const dueDay = studyDayOf(effectiveDue(card), zone);
      return (dueDay < today ? today : dueDay) === day;
    })
    .toSorted((a, b) => effectiveDue(a).localeCompare(effectiveDue(b)) || a.id.localeCompare(b.id));
}
