import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamFlashcard } from "@/entities/learning/examText/examText.flashcards";
import { QUIZ_KINDS, TRUTH, type QuizItem } from "@/entities/learning/examText/examText.games";
import type { LearnerDelivery } from "./assessmentRuntime.selectors";
import { REVIEW_PICKS, REVIEW_RESULTS, type ReviewPick } from "./reviewGames.constants";
import type { ExamReviewDeck, ReviewGameRun, ReviewQuestion, ReviewSelection } from "./reviewGames.types";

const CHOICE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

type ReleasedAnswer = NonNullable<LearnerDelivery["history"][number]["answers"]>[number];

/** Bank kinds a card can show; matching, ordering and essays have no short key to flip to. */
const CARD_TYPES: Partial<Record<string, ExamFlashcard["type"]>> = {
  [QUESTION_KINDS.SINGLE_CHOICE]: Q.SINGLE,
  [QUESTION_KINDS.TRUE_FALSE]: Q.SINGLE,
  [QUESTION_KINDS.MULTI_CHOICE]: Q.MULTIPLE,
  [QUESTION_KINDS.SHORT_ANSWER]: Q.FILL_BLANK,
};

function toCard(answer: ReleasedAnswer, index: number, explanation: string | null): ExamFlashcard | null {
  const type = answer.kind ? CARD_TYPES[answer.kind] : undefined;
  if (!type || !answer.prompt) return null;
  if (type === Q.FILL_BLANK && !answer.accepted.length) return null;
  return {
    key: answer.revisionId,
    number: index + 1,
    section: null,
    type,
    prompt: answer.prompt,
    choices:
      type === Q.FILL_BLANK
        ? []
        : (answer.choices ?? []).map((choice, slot) => ({
            letter: CHOICE_LETTERS[slot] ?? `${slot + 1}`,
            text: choice.text,
            isCorrect: answer.options.includes(choice.id),
          })),
    answer: type === Q.FILL_BLANK ? (answer.accepted[0] ?? null) : null,
    explanation,
  };
}

/** The same rules as the exam builder's `quizItems`: multiple answers need a "select all" step. */
function toItem(answer: ReleasedAnswer, index: number): QuizItem | null {
  if (!answer.prompt) return null;
  const base = { key: answer.revisionId, number: index + 1, prompt: answer.prompt, statement: null };
  if (answer.kind === QUESTION_KINDS.SINGLE_CHOICE && answer.options.length === 1)
    return {
      ...base,
      kind: QUIZ_KINDS.CHOICE,
      answer: null,
      options: (answer.choices ?? []).map((choice, slot) => ({
        id: CHOICE_LETTERS[slot] ?? choice.id,
        text: choice.text,
        isCorrect: answer.options.includes(choice.id),
      })),
    };
  if (answer.kind === QUESTION_KINDS.TRUE_FALSE) {
    const isTrue = answer.options.includes(TRUTH.TRUE);
    return {
      ...base,
      kind: QUIZ_KINDS.TRUTH,
      answer: null,
      options: [
        { id: TRUTH.TRUE, text: "", isCorrect: isTrue },
        { id: TRUTH.FALSE, text: "", isCorrect: !isTrue },
      ],
    };
  }
  if (answer.kind === QUESTION_KINDS.SHORT_ANSWER && answer.accepted[0])
    return { ...base, kind: QUIZ_KINDS.TEXT, options: [], answer: answer.accepted[0] };
  return null;
}

/**
 * One deck per round, from the newest hand-in whose release shows answer keys. Questions the rules
 * keep hidden (a wrong answer under "hide incorrect answers") never reach a deck.
 */
export function examReviewDecks(deliveries: readonly LearnerDelivery[]): ExamReviewDeck[] {
  return deliveries.flatMap((delivery) => {
    const attempt = [...delivery.history]
      .filter((item) => item.answers?.length)
      .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""))[0];
    if (!attempt?.answers) return [];
    const explanations = new Map((attempt.explanations ?? []).map((item) => [item.revisionId, item.text]));
    const answers = attempt.answers;
    const cards = answers.flatMap(
      (answer, index) => toCard(answer, index, explanations.get(answer.revisionId) || null) ?? [],
    );
    const items = answers.flatMap((answer, index) => toItem(answer, index) ?? []);
    if (!cards.length && !items.length) return [];
    const outcomes = new Map((attempt.outcomes ?? []).map((item) => [item.revisionId, item]));
    const raceKeys = new Set(items.map((item) => item.key));
    const questions: ReviewQuestion[] = cards.map((card) => {
      const outcome = outcomes.get(card.key);
      return {
        key: card.key,
        number: card.number,
        prompt: card.prompt,
        type: card.type,
        result:
          outcome?.points === undefined
            ? null
            : outcome.points >= outcome.maximum
              ? REVIEW_RESULTS.RIGHT
              : REVIEW_RESULTS.WRONG,
        inRace: raceKeys.has(card.key),
      };
    });
    const shown = new Set(answers.map((answer) => answer.revisionId));
    const withheld = (attempt.outcomes ?? []).filter((item) => !shown.has(item.revisionId)).length;
    return [
      {
        roundId: delivery.id,
        attemptId: attempt.id,
        name: delivery.name,
        ...(delivery.className ? { className: delivery.className } : {}),
        items,
        cards,
        questions,
        withheld,
      },
    ];
  });
}

/** The student's best race score on each round, keyed by round id. */
export function bestRaceScores(
  runs: readonly ReviewGameRun[],
  learnerId: string,
): ReadonlyMap<string, number> {
  const best = new Map<string, number>();
  for (const run of runs)
    if (run.learnerId === learnerId) best.set(run.roundId, Math.max(best.get(run.roundId) ?? 0, run.score));
  return best;
}

/** The question keys a pick covers; a custom pick keeps only keys that are still in the deck. */
export function pickedKeys(deck: ExamReviewDeck, pick: ReviewPick, custom: ReadonlySet<string>): string[] {
  if (pick === REVIEW_PICKS.ALL) return deck.questions.map((question) => question.key);
  if (pick === REVIEW_PICKS.MISSED)
    return deck.questions
      .filter((question) => question.result === REVIEW_RESULTS.WRONG)
      .map((question) => question.key);
  return deck.questions.filter((question) => custom.has(question.key)).map((question) => question.key);
}

/** The deck narrowed to the chosen questions, kept in paper order. */
export function narrowDeck(deck: ExamReviewDeck, keys: readonly string[]): ExamReviewDeck {
  const chosen = new Set(keys);
  return {
    ...deck,
    items: deck.items.filter((item) => chosen.has(item.key)),
    cards: deck.cards.filter((card) => chosen.has(card.key)),
    questions: deck.questions.filter((question) => chosen.has(question.key)),
  };
}

/** The first choice offered: the questions got wrong when there are any, the whole paper otherwise. */
export function initialSelection(deck: ExamReviewDeck): ReviewSelection {
  const missed = deck.questions.some((question) => question.result === REVIEW_RESULTS.WRONG);
  return { pick: missed ? REVIEW_PICKS.MISSED : REVIEW_PICKS.ALL, custom: new Set() };
}
