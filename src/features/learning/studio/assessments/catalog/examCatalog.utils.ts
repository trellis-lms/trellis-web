import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { sampleExamByTitle } from "@/entities/learning/examText/examText.fixtures";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { sessionProgress } from "@/entities/instructor/sessions/assessmentSession.selectors";

const LIVE_STATES = new Set<string>([SESSION_STATES.OPEN, SESSION_STATES.SCHEDULED]);

export const isLiveRound = (session: AssessmentSession) => LIVE_STATES.has(session.state);

export type RoundSummary = { session: AssessmentSession; progress: ReturnType<typeof sessionProgress> };

/** One exam as the catalog and its detail page show it: the latest paper and every round it was handed out in. */
export function examSummary(model: InstructorModel, exam: StandaloneAssessment) {
  const latest = exam.revisions.at(-1);
  if (!latest) return null;
  const rounds: RoundSummary[] = model.assessmentSessions
    .filter((session) => session.assessmentId === exam.id)
    .map((session) => ({ session, progress: sessionProgress(model, session) }));
  const sum = (pick: (round: RoundSummary) => number) =>
    rounds.reduce((total, round) => total + pick(round), 0);
  return {
    exam,
    latest,
    points: scorePoints(Object.values(latest.pointUnits).reduce((total, value) => total + value, 0)),
    questionCount: latest.questionRevisionIds.length,
    games: sampleExamByTitle(latest.title),
    rounds,
    participants: sum((r) => r.progress.participants),
    submitted: sum((r) => r.progress.submitted),
    pending: sum((r) => r.progress.pending),
    live: rounds.filter((r) => isLiveRound(r.session)).length,
  };
}
export type ExamSummary = NonNullable<ReturnType<typeof examSummary>>;

export function teacherExams(model: InstructorModel, userId: string): ExamSummary[] {
  return model.standaloneAssessments
    .filter((exam) => exam.ownerId === userId)
    .flatMap((exam) => examSummary(model, exam) ?? []);
}
