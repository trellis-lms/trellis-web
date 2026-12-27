import { REVIEW_PICKS, REVIEW_RESULTS, type ReviewPick } from "./reviewGames.constants";
import type { ReviewDeck, ReviewSelection } from "./reviewGames.types";

/** The question keys a pick covers; a custom pick keeps only keys that are still in the deck. */
export function pickedKeys(deck: ReviewDeck, pick: ReviewPick, custom: ReadonlySet<string>): string[] {
  if (pick === REVIEW_PICKS.ALL) return deck.questions.map((question) => question.key);
  if (pick === REVIEW_PICKS.MISSED)
    return deck.questions
      .filter((question) => question.result === REVIEW_RESULTS.WRONG)
      .map((question) => question.key);
  return deck.questions.filter((question) => custom.has(question.key)).map((question) => question.key);
}

/** The deck narrowed to the chosen questions, kept in paper order. */
export function narrowDeck(deck: ReviewDeck, keys: readonly string[]): ReviewDeck {
  const chosen = new Set(keys);
  return {
    items: deck.items.filter((item) => chosen.has(item.questionKey)),
    cards: deck.cards.filter((card) => chosen.has(card.key)),
    questions: deck.questions.filter((question) => chosen.has(question.key)),
  };
}

/** The first choice offered: the questions got wrong when there are any, the whole paper otherwise. */
export function initialSelection(deck: ReviewDeck): ReviewSelection {
  const missed = deck.questions.some((question) => question.result === REVIEW_RESULTS.WRONG);
  return { pick: missed ? REVIEW_PICKS.MISSED : REVIEW_PICKS.ALL, custom: new Set() };
}
