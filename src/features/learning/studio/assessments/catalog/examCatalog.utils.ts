import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { sampleExamByTitle } from "@/entities/learning/examText/examText.fixtures";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { sessionProgress } from "@/entities/instructor/sessions/assessmentSession.selectors";

/** Tile colours an exam can get; picked from its id so it keeps the same one on every visit. */
const EXAM_TILES = ["bg-info-subtle", "bg-tint-mint", "bg-tint-amber", "bg-tint-rose"] as const;
// Score bands for colouring an average, as a share of the paper's maximum.
const SCORE_BANDS = { GOOD: 0.8, FAIR: 0.5 } as const;
const LIVE_STATES = new Set<string>([SESSION_STATES.OPEN, SESSION_STATES.SCHEDULED]);

export function examTile(id: string): (typeof EXAM_TILES)[number] {
  const hash = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return EXAM_TILES[hash % EXAM_TILES.length] ?? EXAM_TILES[0];
}

export function scoreTone(score: number, maximum: number) {
  if (maximum <= 0) return "text-fg";
  const share = score / maximum;
  return share >= SCORE_BANDS.GOOD
    ? "text-success"
    : share >= SCORE_BANDS.FAIR
      ? "text-warning"
      : "text-danger";
}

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
