import { LIVE_LIMITS } from "./liveChallenge.constants";
import type { LiveBoardRow, LiveOwnRow, LiveSharedBoard } from "./liveChallenge.types";

const HALF = 2;

/** An instant answer earns everything, one at the last moment half; a wrong one earns nothing. */
export function questionPoints(isRight: boolean, tookMs: number, limitMs: number, isSpeedScored: boolean) {
  if (!isRight) return 0;
  if (!isSpeedScored) return LIVE_LIMITS.MAX_POINTS;
  const share = Math.min(1, Math.max(0, tookMs / limitMs));
  return Math.round(LIVE_LIMITS.MAX_POINTS * (1 - share / HALF));
}

export function rankRows(
  rows: readonly Omit<LiveBoardRow, "rank" | "previousRank">[],
  hasEarlier: boolean,
): LiveBoardRow[] {
  const sorted = [...rows].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  const before = (row: { points: number; gained: number }) => row.points - row.gained;
  return sorted.map((row) => ({
    ...row,
    rank: sorted.findIndex((other) => other.points === row.points) + 1,
    previousRank: hasEarlier ? rows.filter((other) => before(other) > before(row)).length + 1 : null,
  }));
}

/** The first places, and how many more share the last of them. */
export function sharedBoard(rows: readonly LiveBoardRow[]): LiveSharedBoard {
  const shown = rows.slice(0, LIVE_LIMITS.BOARD_PLACES);
  const lastRank = shown.at(-1)?.rank;
  return {
    rows: shown,
    tiedBeyond: rows.slice(LIVE_LIMITS.BOARD_PLACES).filter((row) => row.rank === lastRank).length,
  };
}

export const isSameChoice = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((id) => right.includes(id));

/** A player's own line as a line of the board; none for someone without a place. */
export const rankedRow = (me: LiveOwnRow | null): LiveBoardRow | null =>
  me && me.rank !== null ? { ...me, rank: me.rank } : null;
