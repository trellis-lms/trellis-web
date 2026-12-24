import { FOUR_STATEMENT_SHARES, SCORE_SCALE, SCORE_UNIT_TOLERANCE } from "./scoring.constants";
export function scoreUnits(value: number): number | null {
  const scaled = value * SCORE_SCALE;
  const units = Math.round(scaled);
  return Number.isFinite(value) &&
    value >= 0 &&
    Number.isSafeInteger(units) &&
    Math.abs(scaled - units) <= SCORE_UNIT_TOLERANCE
    ? units
    : null;
}
export const scorePoints = (units: number): number => units / SCORE_SCALE;
export function sumScorePoints(values: readonly number[]): number | null {
  let total = 0;
  for (const value of values) {
    const units = scoreUnits(value);
    if (units === null) return null;
    total += units;
  }
  return Number.isSafeInteger(total) ? scorePoints(total) : null;
}
/** The ordered selection owns the remainder, so equal allocation is reproducible. */
export function allocateScorePoints(total: number, count: number): number[] | null {
  const units = scoreUnits(total);
  if (units === null || !Number.isInteger(count) || count < 1 || units < count) return null;
  const base = Math.floor(units / count),
    remainder = units % count;
  return Array.from({ length: count }, (_, index) => scorePoints(base + (index < remainder ? 1 : 0)));
}
/** The share of its points a partly right statement set earns: a fixed scale for four, else the share right. */
export function statementShare(right: number, total: number): number {
  if (total <= 0) return 0;
  const scale: readonly number[] = FOUR_STATEMENT_SHARES;
  return total === scale.length - 1 ? (scale[right] ?? 0) : right / total;
}
