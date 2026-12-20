import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { InstructorActor, InstructorModel } from "@/entities/instructor/model/instructor.types";
import { publishStandaloneAssessment } from "./assessmentDefinition.preview";
import { DEFINITION_ACTIONS, STANDALONE_RUBRIC_CRITERION } from "./assessmentDefinition.constants";
import type {
  CopyExamQuestionsCommand,
  CopyExamQuestionsResult,
  StandaloneAssessment,
  StandaloneAssessmentRevision,
} from "./assessmentDefinition.types";
import { scorePoints } from "./scoring";

const pointsOf = (revision: StandaloneAssessmentRevision, ids: readonly string[]) =>
  scorePoints(ids.reduce((sum, id) => sum + (revision.pointUnits[id] ?? 0), 0));

function rubricLabelOf(
  model: InstructorModel,
  revision: StandaloneAssessmentRevision,
  ids: readonly string[],
) {
  for (const id of ids) {
    const rubricId = revision.rubricIds[id];
    const label = model.gradingRubrics.find((rubric) => rubric.id === rubricId)?.criteria[0]?.label;
    if (label) return label;
  }
  return STANDALONE_RUBRIC_CRITERION;
}

/**
 * Copies chosen questions of one exam into another exam (its next revision, so rounds already given
 * keep what they used) or into a new exam. The source exam is never changed. Both exams must draw on
 * the same question bank, because an exam's questions all come from one bank.
 */
export function copyExamQuestions(
  model: InstructorModel,
  command: CopyExamQuestionsCommand,
  actor: InstructorActor,
): CopyExamQuestionsResult {
  const source = model.standaloneAssessments.find(
    (item) => item.id === command.sourceAssessmentId && item.ownerId === actor.userId,
  );
  const from = source?.revisions.at(-1);
  if (!source || !from) return { ok: false, error: E.NOT_FOUND };
  const chosen = [...new Set(command.questionRevisionIds)];
  if (!chosen.length || chosen.some((id) => !from.questionRevisionIds.includes(id)))
    return { ok: false, error: E.REQUIRED };
  const target: StandaloneAssessment | undefined = command.targetAssessmentId
    ? model.standaloneAssessments.find(
        (item) => item.id === command.targetAssessmentId && item.ownerId === actor.userId,
      )
    : undefined;
  const into = target?.revisions.at(-1);
  if (command.targetAssessmentId && (!target || !into)) return { ok: false, error: E.NOT_FOUND };
  if (target?.id === source.id) return { ok: false, error: E.REQUIRED };
  if (into && into.bankId !== from.bankId) return { ok: false, error: E.REQUIRED };
  const added = chosen.filter((id) => !into?.questionRevisionIds.includes(id));
  if (!added.length) return { ok: false, error: E.REQUIRED };
  const result = publishStandaloneAssessment(
    model,
    {
      kind: DEFINITION_ACTIONS.PUBLISH,
      assessmentId: target?.id ?? null,
      expectedRevision: target?.revision ?? 0,
      bankId: from.bankId,
      title: into?.title ?? command.newTitle,
      questionRevisionIds: [...(into?.questionRevisionIds ?? []), ...added],
      // Points carry over: the target keeps what it had and gains what the copied questions were worth.
      totalPoints: (into ? pointsOf(into, into.questionRevisionIds) : 0) + pointsOf(from, added),
      rubricLabel: rubricLabelOf(model, from, chosen),
    },
    actor,
  );
  if (!result.ok) return result;
  const assessmentId =
    target?.id ??
    result.model.standaloneAssessments.find(
      (item) => !model.standaloneAssessments.some((known) => known.id === item.id),
    )?.id;
  return assessmentId ? { ok: true, model: result.model, assessmentId } : { ok: false, error: E.FAILURE };
}
