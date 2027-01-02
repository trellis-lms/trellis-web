import type { components } from "@/shared/api/generated/openapi";
import { EXAM_QUESTION_TYPES as Q } from "./examText.constants";
import type { ExamDraft } from "./examText.types";

/*
 * Game rules for reviewing an exam: experience points and levels, the quiz items a timed game
 * asks, the Leitner boxes of spaced review and the scoring of a live class round. Pure functions
 * over the parsed exam, so the same rules can move to the backend when progress is stored there.
 */

export const GAME_XP = {
  CORRECT: 10,
  /** Every this many correct answers in a row raise the multiplier by one. */
  COMBO_STEP: 3,
  MAX_MULTIPLIER: 3,
  /** Level n needs n times this many points. */
  LEVEL_BASE: 100,
  CARD_KNOWN: 5,
  HOST_ROUND: 50,
} as const;

export const TIME_ATTACK = { SECONDS: 60, WRONG_PENALTY_SECONDS: 3, FEEDBACK_MS: 700 } as const;

/** Days until a card in each box is due again (box 1 is reviewed every day). */
export const LEITNER_INTERVALS = [0, 1, 3, 7, 14] as const;

export const ARENA = {
  SECONDS_PER_QUESTION: 20,
  MAX_POINTS: 1000,
  ROUND_QUESTIONS: 5,
  JOIN_INTERVAL_MS: 700,
} as const;

export const QUIZ_KINDS = { CHOICE: "choice", TRUTH: "truth", TEXT: "text" } as const;
export type QuizKind = (typeof QUIZ_KINDS)[keyof typeof QUIZ_KINDS];

export const TRUTH = { TRUE: "true", FALSE: "false" } as const;

/** `isCorrect` is known only where the key is in the browser; a race asks the server. */
export type QuizOption = { id: string; text: string; isCorrect?: boolean };
export type QuizItem = {
  key: string;
  /** The question the item comes from; several statements share one. */
  questionKey: string;
  number: number;
  prompt: string;
  kind: QuizKind;
  /** The statement to judge, for a true/false item. */
  statement: string | null;
  /** The server's id of the statement a true/false item judges. */
  statementId?: string;
  options: QuizOption[];
  answer: string | null;
};

export function comboMultiplier(streak: number): number {
  return Math.min(GAME_XP.MAX_MULTIPLIER, 1 + Math.floor(streak / GAME_XP.COMBO_STEP));
}

export function levelOf(xp: number): { level: number; into: number; needed: number } {
  let level = 1;
  let rest = xp;
  let needed: number = GAME_XP.LEVEL_BASE;
  while (rest >= needed) {
    rest -= needed;
    level += 1;
    needed = GAME_XP.LEVEL_BASE * level;
  }
  return { level, into: rest, needed };
}

/**
 * One quick item per thing to answer: a single-answer question as it is, each true/false
 * statement on its own, a fill-in-the-blank as typed text. Multiple-answer questions need a
 * "select all" step that does not fit a timed game, so they stay in flashcards.
 */
export function quizItems(draft: ExamDraft): QuizItem[] {
  return draft.questions.flatMap((question): QuizItem[] => {
    if (question.issues.length) return [];
    const base = { number: question.index + 1, prompt: question.prompt, answer: null, statement: null };
    if (question.type === Q.SINGLE)
      return [
        {
          ...base,
          key: question.key,
          questionKey: question.key,
          kind: QUIZ_KINDS.CHOICE,
          options: question.choices.map((choice) => ({
            id: choice.letter,
            text: choice.text,
            isCorrect: choice.isCorrect,
          })),
        },
      ];
    if (question.type === Q.TRUE_FALSE)
      return question.choices.map((choice, slot) => ({
        ...base,
        statementId: String(slot + 1),
        key: `${question.key}-${choice.letter}`,
        questionKey: question.key,
        kind: QUIZ_KINDS.TRUTH,
        statement: choice.text,
        options: [
          { id: TRUTH.TRUE, text: "", isCorrect: choice.isCorrect },
          { id: TRUTH.FALSE, text: "", isCorrect: !choice.isCorrect },
        ],
      }));
    if (question.type === Q.FILL_BLANK)
      return [
        {
          ...base,
          key: question.key,
          questionKey: question.key,
          kind: QUIZ_KINDS.TEXT,
          options: [],
          answer: question.answer,
        },
      ];
    return [];
  });
}

/** What was chosen or typed for one item. */
export type QuizReply = { optionId: string | null; typed: string | null };
/** One answer of a race: the item it was given to and the reply. */
export type RaceReply = QuizReply & { item: QuizItem };
type CheckBody = components["schemas"]["PracticeCheckRequest"];
type Check = components["schemas"]["PracticeCheckView"];
/** Answers one question of a saved set, by its parsed key. */
export type QuestionAnswer = CheckBody & { key: string; isKnown?: boolean };

/** A choice id is the option's place, from "1"; a statement is judged on its own, as true or false. */
export function checkBodyOf(item: QuizItem, reply: QuizReply): CheckBody {
  if (item.kind === QUIZ_KINDS.TEXT) return { typed: reply.typed ?? "" };
  if (item.kind === QUIZ_KINDS.TRUTH)
    return {
      ...(item.statementId ? { statementId: item.statementId } : {}),
      choiceIds: reply.optionId === null ? [] : [reply.optionId],
    };
  return { choiceIds: [String(item.options.findIndex((option) => option.id === reply.optionId) + 1)] };
}

/** The server's marking of one race answer, in the item's own option ids. */
export type RaceVerdict = { isCorrect: boolean; rightOptionIds: string[]; answer: string | null };

export function verdictOf(item: QuizItem, { mark, correctChoiceIds, answer }: Check): RaceVerdict {
  return {
    isCorrect: mark === "CORRECT",
    rightOptionIds:
      item.kind === QUIZ_KINDS.TRUTH
        ? correctChoiceIds
        : correctChoiceIds.flatMap((id) => item.options[Number(id) - 1]?.id ?? []),
    answer: answer ?? null,
  };
}

/** A race's replies as the server takes them; a question may appear several times. */
export function raceAnswers(replies: readonly RaceReply[]): QuestionAnswer[] {
  return replies.map(({ item, ...reply }) => ({ key: item.questionKey, ...checkBodyOf(item, reply) }));
}

export type LeitnerCard = { key: string; box: number; dueDay: number };

export function initialSchedule(keys: string[]): LeitnerCard[] {
  return keys.map((key) => ({ key, box: 0, dueDay: 0 }));
}

/** Known moves a card up one box and further out; forgotten sends it back to box 1, due today. */
export function reviewCard(card: LeitnerCard, isKnown: boolean, today: number): LeitnerCard {
  const box = isKnown ? Math.min(LEITNER_INTERVALS.length - 1, card.box + 1) : 0;
  return { ...card, box, dueDay: today + (isKnown ? (LEITNER_INTERVALS[box] ?? 0) : 0) };
}

/** Points for a correct live answer: full points at once, half at the buzzer. */
export function arenaPoints(isCorrect: boolean, elapsedMs: number): number {
  if (!isCorrect) return 0;
  const share = Math.min(1, elapsedMs / (ARENA.SECONDS_PER_QUESTION * 1000));
  return Math.round(ARENA.MAX_POINTS * (1 - share / 2));
}

/** What the learner has done, today and overall: the input of quests and badges. */
export type GameStats = {
  xp: number;
  streakDays: number;
  best: number;
  isActiveToday: boolean;
  reviewedToday: number;
  raceToday: number;
  arenasHosted: number;
  gamesPlayed: number;
};

export const QUEST_IDS = { REVIEW: "review", RACE: "race", ARENA: "arena" } as const;
export type QuestId = (typeof QUEST_IDS)[keyof typeof QUEST_IDS];

/** Three small goals a day, one per game, so each day has something to finish. */
export const DAILY_QUESTS: readonly { id: QuestId; goal: number; xp: number }[] = [
  { id: QUEST_IDS.REVIEW, goal: 10, xp: 30 },
  { id: QUEST_IDS.RACE, goal: 100, xp: 40 },
  { id: QUEST_IDS.ARENA, goal: 1, xp: 50 },
];

export function questProgress(id: QuestId, stats: GameStats): number {
  if (id === QUEST_IDS.REVIEW) return stats.reviewedToday;
  if (id === QUEST_IDS.RACE) return stats.raceToday;
  return stats.arenasHosted;
}

export const BADGE_IDS = {
  FIRST_GAME: "firstGame",
  STREAK: "streak",
  RACER: "racer",
  SCHOLAR: "scholar",
  HOST: "host",
  LEVEL: "level",
} as const;
export type BadgeId = (typeof BADGE_IDS)[keyof typeof BADGE_IDS];

/** Each badge with the goal that earns it, read from the same stats as the quests. */
export const BADGES: readonly { id: BadgeId; goal: number; value: (stats: GameStats) => number }[] = [
  { id: BADGE_IDS.FIRST_GAME, goal: 1, value: (stats) => stats.gamesPlayed },
  { id: BADGE_IDS.STREAK, goal: 7, value: (stats) => stats.streakDays },
  { id: BADGE_IDS.RACER, goal: 150, value: (stats) => stats.best },
  { id: BADGE_IDS.SCHOLAR, goal: 30, value: (stats) => stats.reviewedToday },
  { id: BADGE_IDS.HOST, goal: 1, value: (stats) => stats.arenasHosted },
  { id: BADGE_IDS.LEVEL, goal: 5, value: (stats) => levelOf(stats.xp).level },
];
