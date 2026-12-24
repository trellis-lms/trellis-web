import { GRADEBOOK_QUERY, GRADEBOOK_SCALE, GRADEBOOK_STATUS } from "./gradebook.constants";
import type { GradebookFigures, GradebookFilters, GradebookRow, GradebookStatus } from "./gradebook.types";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const roundScore = (value: number) => Math.round(value * 100) / 100;

const scoreParam = (raw: string | null) => {
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(value) && value >= 0 && value <= GRADEBOOK_SCALE ? value : undefined;
};
const dayParam = (raw: string | null) => (raw && DAY.test(raw) ? raw : undefined);

/** Reads the filters from the address; a value the page does not know is left out. */
export function parseGradebookFilters(params: Pick<URLSearchParams, "get">): GradebookFilters {
  const status = params.get(GRADEBOOK_QUERY.STATUS);
  return {
    q: params.get(GRADEBOOK_QUERY.SEARCH) || undefined,
    classKey: params.get(GRADEBOOK_QUERY.CLASS) || undefined,
    roundId: params.get(GRADEBOOK_QUERY.EXAM) || undefined,
    status: Object.values(GRADEBOOK_STATUS).find((value): value is GradebookStatus => value === status),
    min: scoreParam(params.get(GRADEBOOK_QUERY.MIN)),
    max: scoreParam(params.get(GRADEBOOK_QUERY.MAX)),
    from: dayParam(params.get(GRADEBOOK_QUERY.FROM)),
    to: dayParam(params.get(GRADEBOOK_QUERY.TO)),
  };
}

export function gradebookFigures(rows: readonly GradebookRow[]): GradebookFigures {
  const scores = rows.flatMap((row) => (row.scoreOfTen === null ? [] : [row.scoreOfTen]));
  return {
    rows: rows.length,
    handedIn: rows.filter((row) => row.handIn !== GRADEBOOK_STATUS.NOT_HANDED_IN).length,
    toMark: rows.filter((row) => row.marking === GRADEBOOK_STATUS.TO_MARK).length,
    average: scores.length ? roundScore(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null,
    highest: scores.length ? Math.max(...scores) : null,
    lowest: scores.length ? Math.min(...scores) : null,
  };
}
