/**
 * When a round allows several attempts, the highest score counts and a tie goes to the earlier one.
 * The one place that rule lives: the teacher feeds it graded papers, the student released ones.
 * An attempt with no score yet is never counted.
 */
export function countedAttempt<T>(
  oldestFirst: readonly T[],
  scoreOf: (attempt: T) => number | null | undefined,
): T | undefined {
  let best: { attempt: T; score: number } | undefined;
  for (const attempt of oldestFirst) {
    const score = scoreOf(attempt);
    if (score === null || score === undefined) continue;
    if (!best || score > best.score) best = { attempt, score };
  }
  return best?.attempt;
}
