import { latestSubmitted } from "@/entities/learning/revisions/revision.selectors";
import { validAuthoringDocument } from "../courses/authoringDocument.preview";
import { richAssetIds } from "@/ui/editor/richText.document";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES,
} from "../model/instructor.constants";
import {
  ASSESSMENT_DURATION_MIN,
  ASSESSMENT_DURATION_MAX,
  ASSESSMENT_ATTEMPTS_MAX,
  ASSESSMENT_FEEDBACK,
} from "./assessmentReview.constants";
import { canReadSubmission, gradeTotal } from "../grading/grading.preview";
import type {
  InstructorModel,
  InstructorActor,
  InstructorPersona,
  InstructorResult,
} from "../model/instructor.types";
import type { AssessmentSettingsCommand, ReviewAttempt } from "./assessmentReview.types";
export function canReadReviewAttempt(
  model: InstructorModel,
  persona: InstructorPersona,
  attempt: ReviewAttempt,
): boolean {
  const course = model.courses.find(
    (item) => item.course.slug === attempt.courseSlug && instructorCanReadCourse(persona, item),
  );
  const version = course?.versioning.history.find((item) => item.id === attempt.versionId);
  const assessment = version?.content.assessments.find((item) => item.id === attempt.assessmentId);
  return (
    Boolean(
      assessment &&
      attempt.answers.every(
        (answer) =>
          assessment.questionRevisionIds.includes(answer.revisionId) &&
          model.questionBank.some(
            (question) =>
              question.courseSlug === attempt.courseSlug &&
              question.revisions.some((revision) => revision.id === answer.revisionId),
          ),
      ),
    ) &&
    instructorCan(persona, C.QUESTION_READ) &&
    attempt.answers.some((answer) =>
      Boolean(
        answer.manualSubmissionId &&
        model.gradingSubmissions.some(
          (sub) =>
            sub.id === answer.manualSubmissionId &&
            sub.learnerUserId === attempt.learnerUserId &&
            sub.courseSlug === attempt.courseSlug &&
            sub.courseVersionId === attempt.versionId &&
            canReadSubmission(model, persona, sub),
        ),
      ),
    )
  );
}
export function attemptScore(model: InstructorModel, attempt: ReviewAttempt) {
  const values = attempt.answers.map((answer) => {
    if (!answer.manualSubmissionId) return answer.points;
    const sub = latestSubmitted(model, answer.manualSubmissionId);
    const latest = sub?.grades.at(-1);
    return latest ? gradeTotal(latest) : null;
  });
  return {
    pending: values.filter((value) => value === null).length,
    score: values.reduce<number>((sum, value) => sum + (value ?? 0), 0),
  };
}
export function applyAssessmentSettings(
  model: InstructorModel,
  command: AssessmentSettingsCommand,
  actor: InstructorActor,
): InstructorResult {
  const course = model.courses.find(
    (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!course) return { ok: false, error: E.NOT_FOUND };
  if (!instructorCan(actor.persona, C.ASSESSMENT_WRITE) || !instructorCan(actor.persona, C.ANSWER_READ))
    return { ok: false, error: E.FORBIDDEN };
  if (!course.versioning.draft) return { ok: false, error: E.FORBIDDEN };
  if (course.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  const settings = command.settings;
  if (
    (settings.instructions !== undefined &&
      (!validAuthoringDocument(settings.instructions, command.courseSlug) ||
        richAssetIds(settings.instructions).some((id) => model.revokedAuthoringAssets.includes(id)))) ||
    !command.confirmed ||
    !command.title.trim() ||
    !course.lessons.some((item) => item.id === command.lessonId) ||
    !Number.isInteger(settings.durationMinutes) ||
    settings.durationMinutes < ASSESSMENT_DURATION_MIN ||
    settings.durationMinutes > ASSESSMENT_DURATION_MAX ||
    !Number.isInteger(settings.maxAttempts) ||
    settings.maxAttempts < 1 ||
    settings.maxAttempts > ASSESSMENT_ATTEMPTS_MAX ||
    !Object.values(ASSESSMENT_FEEDBACK).includes(settings.feedback)
  )
    return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return { ok: false, error: actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT ? E.CONFLICT : E.FAILURE };
  const original = course.versioning.assessments.find((item) => item.id === command.assessmentId);
  if (command.assessmentId && !original) return { ok: false, error: E.NOT_FOUND };
  const assessment = {
    ...original,
    id: original?.id ?? `assessment-${model.activitySequence}`,
    title: command.title.trim(),
    lessonId: command.lessonId,
    questionRevisionIds: original?.questionRevisionIds ?? [],
    ready: original?.ready ?? false,
    settings,
  };
  return {
    ok: true,
    model: {
      ...model,
      courses: model.courses.map((item) =>
        item !== course
          ? item
          : {
              ...item,
              revision: item.revision + 1,
              versioning: {
                ...item.versioning,
                assessments: original
                  ? item.versioning.assessments.map((row) => (row === original ? assessment : row))
                  : [...item.versioning.assessments, assessment],
              },
            },
      ),
    },
  };
}
