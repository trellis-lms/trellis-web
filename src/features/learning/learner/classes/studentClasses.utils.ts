import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import {
  LEARNER_ROUND_KINDS as KIND,
  LEARNER_ROUND_STATUSES as STATUS,
} from "@/entities/learning/assessment/learnerRounds.constants";
import type { LearnerResult, LearnerRound } from "@/entities/learning/assessment/learnerRounds.selectors";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";

const OPEN_STATUSES: ReadonlySet<string> = new Set([STATUS.TO_DO, STATUS.IN_PROGRESS]);
export const isOpenRound = (round: LearnerRound) => OPEN_STATUSES.has(round.status);

export type StudentFigures = {
  toDo: number;
  /** Exams handed in; video lessons are counted apart, since only exams are marked. */
  handedIn: number;
  videosDone: number;
  waiting: number;
  released: number;
  /** Mean of the released papers on the 10-point scale, so papers of different totals compare. */
  average: number | null;
};

export type StudentClass = {
  group: TeachingCohort;
  rounds: LearnerRound[];
  results: LearnerResult[];
  figures: StudentFigures;
  /** The open round with the nearest deadline, which the class card and page lead with. */
  next: LearnerRound | undefined;
};

/** Counts across a set of rounds and hand-ins, as the home page and each class show them. */
export function studentFigures(
  rounds: readonly LearnerRound[],
  results: readonly LearnerResult[],
): StudentFigures {
  const scored = results.filter(
    (result): result is LearnerResult & { score: number; maximum: number } =>
      result.score !== undefined && result.maximum !== undefined && result.maximum > 0,
  );
  // Every paper is counted as waiting or released; the average takes one attempt per round.
  const counted = scored.filter((result) => result.isCounted);
  const finished = rounds.filter((round) => round.status === STATUS.HANDED_IN);
  return {
    toDo: rounds.filter(isOpenRound).length,
    handedIn: finished.filter((round) => round.kind === KIND.EXAM).length,
    videosDone: finished.filter((round) => round.kind === KIND.VIDEO).length,
    waiting: results.length - scored.length,
    released: scored.length,
    average: counted.length
      ? (counted.reduce((sum, result) => sum + result.score / result.maximum, 0) / counted.length) *
        GRADE_SCALE
      : null,
  };
}

/** The classes the student is a member of, each with the rounds given to it and the student's hand-ins there. */
export function studentClasses(
  model: InstructorModel,
  memberId: string,
  rounds: readonly LearnerRound[],
  results: readonly LearnerResult[],
): StudentClass[] {
  return model.teachingCohorts
    .filter((group) => group.members.some((member) => member.id === memberId))
    .map((group) => {
      const own = rounds.filter((round) => round.classId === group.id);
      const handed = results.filter((result) => result.classId === group.id);
      return {
        group,
        rounds: own,
        results: handed,
        figures: studentFigures(own, handed),
        next: own.find(isOpenRound),
      };
    })
    .sort(
      (a, b) => Number(a.group.personal?.archived ?? false) - Number(b.group.personal?.archived ?? false),
    );
}

/** A round's counted result, else its newest hand-in, so a row can show the score in place of a status. */
export function resultForRound(results: readonly LearnerResult[], roundId: string) {
  return (
    results.find((result) => result.roundId === roundId && result.isCounted) ??
    results.find((result) => result.roundId === roundId)
  );
}
