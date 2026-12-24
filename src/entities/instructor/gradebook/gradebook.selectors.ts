import { ASSESSMENT_SOURCE_KINDS } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import { dayKey } from "@/shared/lib/format";
import { listClassStudents, sampleEmail } from "../learners/learnerManagement.selectors";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import { PARTICIPATION, SESSION_STATES } from "../sessions/assessmentSession.constants";
import {
  canManageSession,
  canReadSession,
  hasHandedIn,
  paperToOpen,
  participationStatus,
  sessionMaximum,
} from "../sessions/assessmentSession.selectors";
import { GRADEBOOK_LINK_CLASS, GRADEBOOK_SCALE, GRADEBOOK_STATUS } from "./gradebook.constants";
import type { GradebookFilters, GradebookRow, GradebookStatus } from "./gradebook.types";
import { roundScore } from "./gradebook.utils";

const NOT_GIVEN: ReadonlySet<string> = new Set([
  SESSION_STATES.DRAFT,
  SESSION_STATES.SCHEDULED,
  SESSION_STATES.CANCELLED,
]);

/** Every student of every exam the teacher has given out, newest exam first. */
export function gradebookRows(
  model: InstructorModel,
  persona: InstructorPersona,
  userId?: string,
): GradebookRow[] {
  if (!canManageSession(persona)) return [];
  const students = new Map(listClassStudents(model, persona).map((student) => [student.id, student]));
  const classNames = new Map(model.teachingCohorts.map((item) => [item.id, item.name]));
  return model.assessmentSessions
    .filter((session) => !NOT_GIVEN.has(session.state) && canReadSession(model, persona, session, userId))
    .toSorted((a, b) => b.settings.opensAt.localeCompare(a.settings.opensAt))
    .flatMap((session) => {
      const maximum = sessionMaximum(model, session);
      return session.participants.flatMap((seat): GradebookRow[] => {
        const status = participationStatus(model, session, seat);
        if (status === PARTICIPATION.INVALIDATED || status === PARTICIPATION.RESTRICTED) return [];
        const student = students.get(seat.learnerId) ?? (seat.userId ? students.get(seat.userId) : undefined);
        const paper = hasHandedIn(model, session, seat) ? paperToOpen(model, session, seat) : null;
        const handedInAt = paper?.attempt.submittedAt ?? null;
        const score = paper && !paper.pending ? paper.score : null;
        return [
          {
            key: `${session.id}:${seat.learnerId}`,
            studentKey: student?.id ?? seat.learnerId,
            name: student?.name ?? seat.name ?? seat.alias,
            email: seat.email || student?.email || (seat.via || !seat.name ? "" : sampleEmail(seat.name)),
            classKey: seat.via || !seat.cohortId ? GRADEBOOK_LINK_CLASS : seat.cohortId,
            className: seat.via || !seat.cohortId ? null : (classNames.get(seat.cohortId) ?? null),
            roundId: session.id,
            exam: session.settings.name,
            givenAt: session.settings.opensAt,
            dueAt: session.settings.dueAt,
            handIn: !paper
              ? GRADEBOOK_STATUS.NOT_HANDED_IN
              : isFinishedLate(handedInAt, session.settings.dueAt)
                ? GRADEBOOK_STATUS.LATE
                : GRADEBOOK_STATUS.HANDED_IN,
            handedInAt,
            marking: !paper
              ? null
              : paper.pending
                ? GRADEBOOK_STATUS.TO_MARK
                : status === PARTICIPATION.RELEASED
                  ? GRADEBOOK_STATUS.RELEASED
                  : status === PARTICIPATION.CHANGED
                    ? GRADEBOOK_STATUS.CHANGED
                    : GRADEBOOK_STATUS.READY,
            score,
            maximum,
            scoreOfTen:
              score !== null && maximum > 0 ? roundScore((score / maximum) * GRADEBOOK_SCALE) : null,
            paper: paper && {
              attemptId: paper.attempt.id,
              isStandalone: session.source.kind === ASSESSMENT_SOURCE_KINDS.STANDALONE,
            },
          },
        ];
      });
    });
}

function hasStatus(row: GradebookRow, status: GradebookStatus) {
  // "Handed in" means a paper is in; a late one is in as well.
  if (status === GRADEBOOK_STATUS.HANDED_IN) return row.handIn !== GRADEBOOK_STATUS.NOT_HANDED_IN;
  return row.handIn === status || row.marking === status;
}

/** The conditions combine: a row has to meet every one that is set. */
export function filterGradebook(rows: readonly GradebookRow[], filters: GradebookFilters): GradebookRow[] {
  const needle = normalizeAnswer(filters.q ?? "");
  return rows.filter((row) => {
    if (needle && !normalizeAnswer(row.name).includes(needle) && !row.email.toLowerCase().includes(needle))
      return false;
    if (filters.classKey && row.classKey !== filters.classKey) return false;
    if (filters.roundId && row.roundId !== filters.roundId) return false;
    if (filters.status && !hasStatus(row, filters.status)) return false;
    if (filters.min !== undefined && (row.scoreOfTen === null || row.scoreOfTen < filters.min)) return false;
    if (filters.max !== undefined && (row.scoreOfTen === null || row.scoreOfTen > filters.max)) return false;
    if (!filters.from && !filters.to) return true;
    if (!row.handedInAt) return false;
    const day = dayKey(row.handedInAt);
    return (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to);
  });
}
