import {
  RELEASE_CHANNELS,
  RELEASE_RULES,
  ROUND_AUDIENCES,
  ROUND_MODES,
  ROUND_STATES,
} from "./examRounds.constants";
import type {
  ReleaseChannel,
  ReleaseRule,
  RoundAudience,
  RoundMode,
  RoundReleaseRules,
  RoundState,
} from "./examRounds.types";

/**
 * What a release rule really does in a round. The server's `ResultDisclosure` is the authority: in an
 * exam the key and the explanations stay shut while anyone may still be writing, whatever the rule
 * says. Every screen that describes the rules reads them through here.
 */
export const HELD_THRESHOLD = "THRESHOLD_CLOSED";
export type EffectiveRelease = ReleaseRule | typeof HELD_THRESHOLD;

export type ReleaseRound = { mode: RoundMode; isClosed: boolean };

const HELD_CHANNELS: ReadonlySet<ReleaseChannel> = new Set(["answers", "explanations"]);

export const isRoundClosed = (state: RoundState) =>
  state === ROUND_STATES.CLOSED || state === ROUND_STATES.ARCHIVED;

/** Whether the key cannot open yet, whatever the rules are. */
export const isKeyHeld = ({ mode, isClosed }: ReleaseRound) => mode === ROUND_MODES.EXAM && !isClosed;

export function effectiveRelease(
  rule: ReleaseRule,
  channel: ReleaseChannel,
  round: ReleaseRound,
): EffectiveRelease {
  if (!isKeyHeld(round) || !HELD_CHANNELS.has(channel)) return rule;
  if (rule === RELEASE_RULES.FINAL) return RELEASE_RULES.CLOSED;
  return rule === RELEASE_RULES.THRESHOLD ? HELD_THRESHOLD : rule;
}

export type SeatSettings = { mode: RoundMode; maxAttempts: number | null };

/** In an exam, marks stay shut for every student who may still write again. */
export const areMarksHeld = ({ mode, maxAttempts }: SeatSettings) =>
  mode === ROUND_MODES.EXAM && maxAttempts !== 1;

/**
 * A guest on a round's public link can always take another seat, so their marks wait too, unless
 * the link is the only way in. The settings do not say whether such a link is on.
 */
export const areGuestMarksHeld = ({ mode, audience }: { mode: RoundMode; audience: RoundAudience }) =>
  mode === ROUND_MODES.EXAM && audience !== ROUND_AUDIENCES.LINK;

/** Whether something in these settings opens only once the round closes. */
export function waitsForClosing(settings: SeatSettings & { release: RoundReleaseRules }): boolean {
  const { mode, release } = settings;
  const isOpened = (channel: ReleaseChannel) =>
    (release[channel] ?? RELEASE_RULES.NEVER) !== RELEASE_RULES.NEVER;
  return (
    RELEASE_CHANNELS.some((channel) => release[channel] === RELEASE_RULES.CLOSED) ||
    (mode === ROUND_MODES.EXAM && RELEASE_CHANNELS.some((c) => HELD_CHANNELS.has(c) && isOpened(c))) ||
    (areMarksHeld(settings) && isOpened("marks"))
  );
}
