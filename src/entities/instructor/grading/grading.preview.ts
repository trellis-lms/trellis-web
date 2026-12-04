import { validateGradingScores } from "./grading.validation";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
} from "../model/instructor.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import { canReadTeachingCohort } from "../groups/teachingGroups.preview";
import { TEACHING_ASSIGNMENT_STATES } from "../groups/teachingGroups.constants";
import { GRADING_DELEGATION_STATES, GRADING_ERRORS, GRADING_AUTHOR } from "./grading.constants";
import type { InstructorModel, InstructorPersona, InstructorActor } from "../model/instructor.types";
import type { GradingSubmission, GradingCommand, GradingResult, GradeEntry } from "./grading.types";
export function gradingContext(model: InstructorModel, submission: GradingSubmission) {
  const course = model.courses.find((item) => item.course.slug === submission.courseSlug);
  const version = course?.versioning.history.find((item) => item.id === submission.courseVersionId);
  const assessment = version?.content.assessments.find(
    (item) =>
      item.id === submission.assessmentId && item.questionRevisionIds.includes(submission.questionRevisionId),
  );
  const cohort = model.teachingCohorts.find(
    (item) =>
      item.id === submission.cohortId &&
      item.scope === course?.scope &&
      item.members.some((member) => member.id === submission.studentId),
  );
  const question = model.questionBank.find(
    (item) =>
      item.courseSlug === course?.course.slug &&
      item.revisions.some((revision) => revision.id === submission.questionRevisionId),
  );
  const revision = question?.revisions.find((item) => item.id === submission.questionRevisionId);
  const rubric = model.gradingRubrics.find(
    (item) => item.id === submission.rubricId && item.questionRevisionId === submission.questionRevisionId,
  );
  return course && version && assessment && cohort && question && revision && rubric
    ? { course, version, assessment, cohort, question, revision, rubric }
    : null;
}
export function activeSubmissionDelegation(
  model: InstructorModel,
  persona: InstructorPersona,
  submission: GradingSubmission,
) {
  return model.submissionDelegations.find(
    (item) =>
      item.persona === persona &&
      item.courseSlug === submission.courseSlug &&
      item.submissionIds.includes(submission.id) &&
      item.state === GRADING_DELEGATION_STATES.ACTIVE &&
      item.from <= INSTRUCTOR_NOW &&
      item.until > INSTRUCTOR_NOW,
  );
}
function groupSubmissionAccess(
  model: InstructorModel,
  persona: InstructorPersona,
  submission: GradingSubmission,
): boolean {
  const context = gradingContext(model, submission);
  return Boolean(
    context &&
    instructorCanReadCourse(persona, context.course) &&
    canReadTeachingCohort(persona, context.cohort) &&
    model.courseAssignments.some(
      (assignment) =>
        assignment.cohortId === context.cohort.id &&
        assignment.courseSlug === context.course.course.slug &&
        assignment.versionId === context.version.id &&
        assignment.state === TEACHING_ASSIGNMENT_STATES.ASSIGNED,
    ),
  );
}
export function canReadSubmission(
  model: InstructorModel,
  persona: InstructorPersona,
  submission: GradingSubmission,
): boolean {
  return (
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.SUBMISSION_READ) &&
    Boolean(gradingContext(model, submission)) &&
    (groupSubmissionAccess(model, persona, submission) ||
      Boolean(activeSubmissionDelegation(model, persona, submission)))
  );
}
export function canReadGradingKey(
  model: InstructorModel,
  persona: InstructorPersona,
  submission: GradingSubmission,
): boolean {
  return (
    canReadSubmission(model, persona, submission) &&
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.GRADING_KEY_READ) &&
    (groupSubmissionAccess(model, persona, submission) ||
      Boolean(activeSubmissionDelegation(model, persona, submission)?.canReadKey))
  );
}
export function canGradeSubmission(
  model: InstructorModel,
  persona: InstructorPersona,
  submission: GradingSubmission,
): boolean {
  return (
    canReadGradingKey(model, persona, submission) &&
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.GRADE_WRITE) &&
    (groupSubmissionAccess(model, persona, submission) ||
      Boolean(activeSubmissionDelegation(model, persona, submission)?.canGrade))
  );
}
export function gradeTotal(entry: GradeEntry): number {
  return Object.values(entry.scores).reduce((total, value) => total + value, 0);
}
export function applyGradingCommand(
  model: InstructorModel,
  command: GradingCommand,
  actor: InstructorActor,
): GradingResult {
  const submission = model.gradingSubmissions.find(
    (item) => item.id === command.submissionId && canReadSubmission(model, actor.persona, item),
  );
  if (!submission) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (!canGradeSubmission(model, actor.persona, submission))
    return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  const context = gradingContext(model, submission);
  if (
    !context ||
    context.rubric.criteria.reduce((sum, item) => sum + item.max, 0) !== context.revision.payload.points
  )
    return { ok: false, error: GRADING_ERRORS.GRAPH };
  if (submission.revision !== command.draft.expectedRevision)
    return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  const criteria = context.rubric.criteria;
  const invalidScores = validateGradingScores(context.rubric, command.draft);
  if (invalidScores) return { ok: false, error: invalidScores };
  if (!command.draft.reason.trim()) return { ok: false, error: GRADING_ERRORS.REASON };
  if (!command.confirmed) return { ok: false, error: GRADING_ERRORS.CONFIRM };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return {
      ok: false,
      error:
        actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT
          ? INSTRUCTOR_ERRORS.CONFLICT
          : INSTRUCTOR_ERRORS.FAILURE,
    };
  const delegation = activeSubmissionDelegation(model, actor.persona, submission);
  const entry: GradeEntry = {
    id: `grade-${model.gradeSequence}`,
    actor: delegation ? "Delegated reviewer" : context.cohort.instructorName || GRADING_AUTHOR,
    at: INSTRUCTOR_NOW,
    rubricId: submission.rubricId,
    scores: Object.fromEntries(criteria.map((item) => [item.id, Number(command.draft.scores[item.id])])),
    feedback: command.draft.feedback.trim(),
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
