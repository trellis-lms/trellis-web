import { answerTile } from "@/features/learning/shared/games/gameLook";
import {
  LIVE_ANSWER_STATES as S,
  type LiveAnswerState,
} from "@/entities/liveChallenge/liveChallenge.constants";
import { LIVE_TIMING as TIME } from "@/entities/liveChallenge/liveChallenge.constants";
import { Check, Minus, X } from "@/ui/icons/lucide";

/** Where the answers are drawn: across a classroom, next to the teacher's controls, or under a thumb. */
export const LIVE_SCALES = { SCREEN: "screen", DESK: "desk", PHONE: "phone" } as const;
export type LiveScale = (typeof LIVE_SCALES)[keyof typeof LIVE_SCALES];

export const LIVE_HURRY_SECONDS = 5;
const MS = 1000;
export const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / MS));

const FIRST_LETTER = "A".charCodeAt(0);
/** Colours repeat after four options, so the letter is what always tells two answers apart. */
export const optionLetter = (slot: number) => String.fromCharCode(FIRST_LETTER + slot);
export const optionTile = answerTile;

/** Prompts from one line to a paragraph have to fit the same screen. */
const PROMPT_LENGTHS = { SHORT: 70, MEDIUM: 180 } as const;
const PROMPT_SIZES: Record<LiveScale, readonly [string, string, string]> = {
  screen: ["text-4xl xl:text-6xl", "text-3xl xl:text-5xl", "text-2xl xl:text-3xl"],
  desk: ["text-2xl xl:text-4xl", "text-xl xl:text-3xl", "text-lg xl:text-2xl"],
  phone: ["text-2xl", "text-xl", "text-lg"],
};
export function promptSize(prompt: string, scale: LiveScale) {
  const [short, medium, long] = PROMPT_SIZES[scale];
  return prompt.length <= PROMPT_LENGTHS.SHORT
    ? short
    : prompt.length <= PROMPT_LENGTHS.MEDIUM
      ? medium
      : long;
}

export const OUTCOME_LOOK: Record<LiveAnswerState, { icon: typeof Check; tile: string; ink: string }> = {
  [S.RIGHT]: { icon: Check, tile: "bg-success text-on-brand", ink: "text-success" },
  [S.WRONG]: { icon: X, tile: "bg-danger text-on-danger", ink: "text-danger" },
  [S.NONE]: { icon: Minus, tile: "bg-surface-sunken text-fg-muted", ink: "text-fg-muted" },
};

export const TIMER_TONES = { CALM: "text-fg-brand", HURRY: "text-danger" } as const;

/** The gained points are read before the lanes start to move. */
const SETTLE_AFTER_MS = 1_200;
/** The answers first; then, where the class may see it, the board, which moves after a moment. */
export function revealStage(
  room: { revealedAt: number | null; settings: { isBoardShown: boolean } },
  now: number,
) {
  const shownFor = room.revealedAt === null ? 0 : now - room.revealedAt;
  return {
    isBoard: room.settings.isBoardShown && shownFor >= TIME.REVEAL_ANSWERS_MS,
    isSettled: shownFor >= TIME.REVEAL_ANSWERS_MS + SETTLE_AFTER_MS,
    /** For the teacher's page, where the board is there from the start. */
    isDeskSettled: shownFor >= SETTLE_AFTER_MS,
  };
}
