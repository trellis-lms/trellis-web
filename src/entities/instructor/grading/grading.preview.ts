import { revisionRoot } from "@/entities/learning/revisions/revision.selectors";
import { REVISION_STATES, REVISION_LIMITS } from "@/entities/learning/revisions/revision.types";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { resolveStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import { resolveQuestionRevision } from "../questions/questionAuthoring.selectors";
import { INSTRUCTOR_PERSONAS } from "../model/instructor.constants";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { sumScorePoints } from "@/entities/learning/assessment/scoring";
import { validateGradingScores } from "./grading.validation";
import { INSTRUCTOR_ERRORS, INSTRUCTOR_NOW, INSTRUCTOR_OUTCOMES } from "../model/instructor.constants";
import { GRADING_ERRORS, GRADING_AUTHOR } from "./grading.constants";
import type { InstructorModel, InstructorPersona, InstructorActor } from "../model/instructor.types";
import type { GradingSubmission, GradingCommand, GradingResult, GradeEntry } from "./grading.types";
export function gradingContext(model: InstructorModel, submission: GradingSubmission): GradingContext {
  if (submission.revisionInfo) {
    const root = revisionRoot(model, submission);
    return root && submission.revisionInfo.state !== REVISION_STATES.DRAFT
      ? rootGradingContext(model, root)
      : null;
  }
  return rootGradingContext(model, submission);
}
type GradingContext = ReturnType<typeof rootGradingContext>;
function rootGradingContext(model: InstructorModel, submission: GradingSubmission) {
  if (submission.source?.kind !== SOURCE.STANDALONE) return null;
  const session = model.assessmentSessions.find(
    (s) => s.id === submission.sessionId && JSON.stringify(s.source) === JSON.stringify(submission.source),
  );
  const snapshot = session && deliverySnapshot(model, session);
  const definition = resolveStandaloneAssessment(model, submission.source);
  const root = revisionRoot(model, submission);
  if (!root || submission.revisionInfo?.state === REVISION_STATES.DRAFT) return null;
  const cohort = model.teachingCohorts.find((c) => c.id === submission.cohortId && c.id === session?.classId);
  const pinned = session?.participants.some(
    (p) =>
      p.userId === submission.learnerUserId &&
      (p.attemptIds ?? [p.attemptId]).some((id) =>
        model.assessmentAttempts.some(
          (a) => a.id === id && a.answers.some((answer) => answer.manualSubmissionId === root.id),
        ),
      ),
  );
  const entry = resolveQuestionRevision(model, submission.questionRevisionId);
  const rubric = model.gradingRubrics.find(
    (r) =>
      r.id === submission.rubricId &&
      r.questionRevisionId === submission.questionRevisionId &&
      snapshot?.rubricIds[submission.questionRevisionId] === r.id,
  );
  const units = snapshot?.pointUnits[submission.questionRevisionId];
  return session && snapshot && definition && cohort && pinned && entry && rubric && units !== undefined
    ? {
        kind: SOURCE.STANDALONE,
        title: definition.revision.title,
        edition: definition.revision.number,
        maximum: scorePoints(units),
        assessment: { title: definition.revision.title },
        cohort,
        ...entry,
        rubric,
        ownerId: snapshot.ownerId,
      }
    : null;
}
/** The teacher who owns the round reads, keys and grades its papers; nobody grades their own. */
function ownsSubmission(
  model: InstructorModel,
  persona: InstructorPersona,
  submission: GradingSubmission,
  userId?: string,
): boolean {
  const context = gradingContext(model, submission);
  return Boolean(
    context &&
    context.ownerId === userId &&
    userId !== submission.learnerUserId &&
    userId !== submission.actorId &&
    persona === INSTRUCTOR_PERSONAS.PERSONAL,
  );
}
export const canReadSubmission = ownsSubmission;
export const canReadGradingKey = ownsSubmission;
export const canGradeSubmission = ownsSubmission;
export function gradeTotal(entry: GradeEntry): number {
  return (
    sumScorePoints(Object.values(entry.scores)) ??
    Object.values(entry.scores).reduce((total, value) => total + value, 0)
  );
}
export function applyGradingCommand(
  model: InstructorModel,
  command: GradingCommand,
  actor: InstructorActor,
): GradingResult {
  const submission = model.gradingSubmissions.find(
    (item) => item.id === command.submissionId && canReadSubmission(model, actor.persona, item, actor.userId),
  );
  if (!submission) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (!canGradeSubmission(model, actor.persona, submission, actor.userId))
    return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  const context = gradingContext(model, submission);
  if (!context || sumScorePoints(context.rubric.criteria.map((item) => item.max)) !== context.maximum)
    return { ok: false, error: GRADING_ERRORS.GRAPH };
  if (submission.revision !== command.draft.expectedRevision)
    return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  const criteria = context.rubric.criteria;
  const invalidScores = validateGradingScores(context.rubric, command.draft);
  if (invalidScores) return { ok: false, error: invalidScores };
  const tasks = command.draft.tasks ?? [];
  if (
    tasks.length > REVISION_LIMITS.TASKS ||
    new Set(tasks.map((t) => t.id)).size !== tasks.length ||
    tasks.some(
      (t) =>
        !t.id.trim() ||
        !t.text.trim() ||
        t.text.length > REVISION_LIMITS.NOTE ||
        !criteria.some((c) => c.id === t.criterionId),
    ) ||
    command.draft.feedback.length > REVISION_LIMITS.NOTE
  )
    return { ok: false, error: GRADING_ERRORS.REASON };
  // A first grade is the teacher's own judgement; only changing a recorded score needs a reason
  // and an explicit confirmation, because that is what an audit has to reconstruct.
  const adjusting = submission.grades.length > 0;
  if (adjusting && !command.draft.reason.trim()) return { ok: false, error: GRADING_ERRORS.REASON };
  if (adjusting && !command.confirmed) return { ok: false, error: GRADING_ERRORS.CONFIRM };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return {
      ok: false,
      error:
        actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT
          ? INSTRUCTOR_ERRORS.CONFLICT
          : INSTRUCTOR_ERRORS.FAILURE,
    };
  const entry: GradeEntry = {
    id: `grade-${model.gradeSequence}`,
    actor: context.cohort.instructorName || GRADING_AUTHOR,
    at: actor.now ?? INSTRUCTOR_NOW,
    rubricId: submission.rubricId,
    scores: Object.fromEntries(criteria.map((item) => [item.id, Number(command.draft.scores[item.id])])),
    feedback: command.draft.feedback.trim(),
    ...(tasks.length ? { tasks: structuredClone(tasks) } : {}),
    reason: command.draft.reason.trim(),
  };
  return {
    ok: true,
    model: {
      ...model,
      gradeSequence: model.gradeSequence + 1,
      gradingSubmissions: model.gradingSubmissions.map((item) =>
        item === submission
          ? { ...item, revision: item.revision + 1, grades: [...item.grades, entry] }
          : item,
      ),
    },
  };
}
