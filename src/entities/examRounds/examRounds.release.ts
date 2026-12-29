import { RELEASE_RULES, ROUND_MODES, ROUND_STATES } from "./examRounds.constants";
import type { ReleaseChannel, ReleaseRule, RoundMode, RoundState } from "./examRounds.types";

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
