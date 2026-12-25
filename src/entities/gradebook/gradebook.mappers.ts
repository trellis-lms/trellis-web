import { GRADEBOOK_LINK_CLASS } from "@/entities/instructor/gradebook/gradebook.constants";
import type { GradebookFilters, GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import { seatKeyOf } from "@/entities/examRounds/examRounds.utils";
import { startOfDay, startOfNextDay } from "@/shared/lib/wallClock";
import { HAND_IN_LABELS, MARKING_LABELS, STATUS_PARAMS } from "./gradebook.constants";
import type { GradebookQuery, GradebookRowDto } from "./gradebook.types";

/** The server compares instants: whole days run from their first instant to the next day's. */
export function toGradebookQuery(filters: GradebookFilters): GradebookQuery {
  const { q, classKey, roundId, status, min, max, from, to } = filters;
  const entries = {
    q: q?.trim() || undefined,
    classId: classKey,
    roundId,
    status: status && STATUS_PARAMS[status],
    minScore: min,
    maxScore: max,
    handedInFrom: from && startOfDay(from),
    handedInTo: to && startOfNextDay(to),
  };
  return Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));
}

export function toGradebookRow(row: GradebookRowDto): GradebookRow {
  const studentKey = seatKeyOf(row);
  return {
    key: `${row.roundId}:${studentKey}`,
    studentKey,
    name: row.name,
    email: row.email ?? "",
    classKey: row.classId ?? GRADEBOOK_LINK_CLASS,
    className: row.className ?? null,
    roundId: row.roundId,
    exam: row.roundName,
    givenAt: row.givenAt,
    dueAt: row.dueAt ?? "",
    handIn: HAND_IN_LABELS[row.handInStatus],
    handedInAt: row.handedInAt ?? null,
    marking: row.markingStatus ? MARKING_LABELS[row.markingStatus] : null,
    score: row.score ?? null,
    maximum: row.maxScore ?? 0,
    scoreOfTen: row.scoreOutOfTen ?? null,
    paper: row.attemptId ? { attemptId: row.attemptId, isStandalone: true } : null,
  };
}
