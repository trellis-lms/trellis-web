import { markOf, RESULT_MARKS } from "@/entities/examAttempts/examAttempts.result";
import { PAPER_MARKS, POINTS_PROBLEMS, type PaperMark, type PointsProblem } from "./examPapers.constants";
import type { PaperQuestion } from "./examPapers.types";

/** The server keeps at most two decimals and refuses more; "7,5" and "7.5" are the same score. */
const POINTS = /^\d+(?:[.,]\d{1,2})?$/;

export function parsePoints(text: string, maximum: number): { points: number } | { problem: PointsProblem } {
  const value = text.trim();
  if (!value) return { problem: POINTS_PROBLEMS.EMPTY };
  if (!POINTS.test(value)) return { problem: POINTS_PROBLEMS.FORMAT };
  const points = Number(value.replace(",", "."));
  return points > maximum ? { problem: POINTS_PROBLEMS.RANGE } : { points };
}

export function paperMarkOf(question: PaperQuestion): PaperMark {
  if (question.manual) return question.points === undefined ? PAPER_MARKS.PENDING : PAPER_MARKS.GRADED;
  const mark = markOf(question);
  return !mark || mark === RESULT_MARKS.WAITING ? PAPER_MARKS.PENDING : mark;
}

/**
 * A question that already has points needs a reason to change; a first score does not, and saving
 * the same score and comment again changes nothing.
 */
export function needsReason(question: PaperQuestion, points: number | undefined, feedback: string): boolean {
  if (question.points === undefined) return false;
  return question.points !== points || (question.feedback ?? "") !== feedback.trim();
}
