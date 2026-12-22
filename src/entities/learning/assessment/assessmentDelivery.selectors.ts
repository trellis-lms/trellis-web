import { resolveStandaloneAssessment } from "./assessmentDefinition.preview";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { scorePoints } from "./scoring";

/** A round delivers an immutable exam revision; the snapshot is what the learner and the teacher both see. */
export function deliverySnapshot(model: InstructorModel, session: AssessmentSession) {
  if (session.assessmentId !== session.source.assessmentId) return null;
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
/**
 * What a question is worth on a delivered paper: the points the teacher set on the exam, and the
 * question bank's own only where the exam sets none.
 */
export function questionMaximum(
  model: InstructorModel,
  snapshot: ReturnType<typeof deliverySnapshot>,
  revisionId: string,
): number {
  const units = snapshot?.pointUnits[revisionId];
  if (units !== undefined) return scorePoints(units);
  return resolveQuestionRevision(model, revisionId)?.revision.payload.points ?? 0;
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
          learnerUserId: m.id,
          name: m.name,
          cohortId: cohort.id,
        }))
    : [];
}
