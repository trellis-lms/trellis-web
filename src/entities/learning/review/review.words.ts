import { ALL_FILTER, FORGETFUL_LAPSES, REVIEW_STATES, WORD_SORTS } from "./review.constants";
import { cardInDeck, effectiveDue, learnerLogs } from "./review.selectors";
import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import { cardInTopic } from "./review.topics";
import type { ReviewCard, ReviewLog, ReviewStore, WordFilter, WordSort } from "./review.types";

export const DEFAULT_WORD_FILTER: WordFilter = {
  query: "",
  state: "",
  cardType: "",
  deckId: ALL_FILTER,
  topic: "",
  language: "",
  forgetfulOnly: false,
  sort: WORD_SORTS.DUE,
};

const MATCH_RANKS = { EXACT: 0, START: 1, WORD: 2, OTHER: 3 } as const;

/**
 * How well a card answers a search, best first, or null when it does not. Case and accents are ignored,
 * so "ngan" finds "ngăn", and a reading may be typed with or without its spaces: "huzhao" finds 护照.
 */
function matchRank(card: ReviewCard, needle: string): number | null {
  const words = [card.surface, card.lemma].map(normalizeAnswer);
  if (words.includes(needle)) return MATCH_RANKS.EXACT;
  if (words.some((word) => word.startsWith(needle))) return MATCH_RANKS.START;
  if (words.some((word) => word.includes(needle))) return MATCH_RANKS.WORD;
  const reading = normalizeAnswer(card.pronunciation.join(" "));
  return [normalizeAnswer(card.meaning), reading, reading.replaceAll(" ", "")].some((text) =>
    text.includes(needle),
  )
    ? MATCH_RANKS.OTHER
    : null;
}

/** Word, reading or meaning. */
export function matchesQuery(card: ReviewCard, query: string): boolean {
  const needle = normalizeAnswer(query);
  return !needle || matchRank(card, needle) !== null;
}

/** The learner's cards that pass the filters, in the chosen order, the best matches of a search first. New cards are not scheduled yet, so they sort last by due. */
export function filterWords(cards: readonly ReviewCard[], filter: WordFilter): ReviewCard[] {
  const kept = cards.filter(
    (card) =>
      matchesQuery(card, filter.query) &&
      (!filter.cardType || card.cardType === filter.cardType) &&
      (!filter.state || card.state === filter.state) &&
      (filter.deckId === ALL_FILTER || cardInDeck(card, filter.deckId)) &&
      (!filter.topic || cardInTopic(card, filter.topic)) &&
      (!filter.language || card.language === filter.language) &&
      (!filter.forgetfulOnly || card.lapses >= FORGETFUL_LAPSES),
  );
  const sorted = sortWords(kept, filter.sort);
  const needle = normalizeAnswer(filter.query);
  if (!needle) return sorted;
  // The sort is stable, so cards that match equally well keep the chosen order.
  const rank = (card: ReviewCard) => matchRank(card, needle) ?? MATCH_RANKS.OTHER;
  return sorted.toSorted((a, b) => rank(a) - rank(b));
}

function sortWords(kept: readonly ReviewCard[], sort: WordSort): ReviewCard[] {
  const byId = (a: ReviewCard, b: ReviewCard) => a.id.localeCompare(b.id);
  switch (sort) {
    case WORD_SORTS.NAME:
      return kept.toSorted((a, b) => a.surface.localeCompare(b.surface) || byId(a, b));
    case WORD_SORTS.ADDED:
      return kept.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt) || byId(a, b));
    case WORD_SORTS.LAPSES:
      return kept.toSorted((a, b) => b.lapses - a.lapses || byId(a, b));
    case WORD_SORTS.DUE:
      return kept.toSorted(
        (a, b) =>
          Number(a.state === REVIEW_STATES.NEW) - Number(b.state === REVIEW_STATES.NEW) ||
          effectiveDue(a).localeCompare(effectiveDue(b)) ||
          byId(a, b),
      );
  }
}

/** One card's answers, oldest first. */
export function cardLogs(store: ReviewStore, learnerId: string, cardId: string): ReviewLog[] {
  return learnerLogs(store, learnerId)
    .filter((log) => log.cardId === cardId)
    .toSorted((a, b) => a.reviewedAt.localeCompare(b.reviewedAt));
}
