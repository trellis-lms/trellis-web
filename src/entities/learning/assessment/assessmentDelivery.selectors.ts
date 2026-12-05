import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { COURSE_VERSION_STATES } from "@/entities/instructor/courses/courseVersion.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { resolveStandaloneAssessment } from "./assessmentDefinition.preview";
import { scorePoints, scoreUnits } from "./scoring";

/** Both deliveries resolve immutable content; standalone never manufactures a course/version. */
export function deliverySnapshot(model: InstructorModel, session: AssessmentSession) {
  if (session.assessmentId !== session.source.assessmentId) return null;
  if (session.source.kind === SOURCE.STANDALONE) {
    const resolved = resolveStandaloneAssessment(model, session.source);
    if (!resolved) return null;
    return {
      title: resolved.revision.title,
      questionRevisionIds: [...resolved.revision.questionRevisionIds],
      pointUnits: resolved.revision.pointUnits,
      rubricIds: resolved.revision.rubricIds,
      ownerId: resolved.definition.ownerId,
      scope: resolved.definition.scope,
    };
  }
  if (session.courseSlug !== session.source.courseSlug || session.versionId !== session.source.versionId)
    return null;
  const course = model.courses.find((c) => c.course.slug === session.source.courseSlug);
  const version = course?.versioning.history.find(
    (v) => v.id === session.source.versionId && v.state === COURSE_VERSION_STATES.PUBLISHED,
  );
  const assessment = version?.content.assessments.find((a) => a.id === session.assessmentId);
  if (!course || !assessment) return null;
  return {
    title: assessment.title,
    questionRevisionIds: [...assessment.questionRevisionIds],
    pointUnits: Object.fromEntries(
      assessment.questionRevisionIds.map((id) => [
        id,
        scoreUnits(resolveQuestionRevision(model, id)?.revision.payload.points ?? 0) ?? 0,
      ]),
    ),
    rubricIds: assessment.rubricIds ?? {},
    ownerId: null,
    scope: course.scope,
  };
}
export function deliveryMaximum(model: InstructorModel, session: AssessmentSession) {
  const snapshot = deliverySnapshot(model, session);
  return snapshot ? scorePoints(Object.values(snapshot.pointUnits).reduce((n, v) => n + v, 0)) : 0;
}
export function personalAudience(model: InstructorModel, session: AssessmentSession) {
  const snapshot = deliverySnapshot(model, session);
  const cohort = model.teachingCohorts.find(
    (c) =>
      c.id === session.classId &&
      c.personal &&
      !c.personal.archived &&
      c.instructorId === snapshot?.ownerId &&
      c.scope === snapshot.scope,
  );
  return cohort
    ? cohort.members
        .filter((m) => m.id !== cohort.instructorId)
        .map((m) => ({
          id: `${cohort.id}:${m.id}`,
          studentId: m.id,
          name: m.name,
          cohortId: cohort.id,
        }))
    : [];
}
