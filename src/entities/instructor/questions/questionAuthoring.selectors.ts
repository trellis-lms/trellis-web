import { INSTRUCTOR_CAPABILITIES } from "../model/instructor.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import { QUESTION_USE_KINDS } from "./questionAuthoring.constants";
import { ARCHIVED_QUESTION_USES } from "./questionAuthoring.fixtures";
import { VERSION_REFERENCE_KINDS } from "../courses/courseVersion.constants";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type { AuthoredQuestion, AuthoredRevision, QuestionUse } from "./questionAuthoring.types";
import { canReadQuestionBank } from "./questionBank.preview";
export function canReadQuestion(
  model: InstructorModel,
  persona: InstructorPersona,
  question: AuthoredQuestion,
  userId?: string,
): boolean {
  if (question.bankId) {
    const bank = model.questionBanks.find((item) => item.id === question.bankId);
    return Boolean(bank && canReadQuestionBank(persona, bank, userId));
  }
  const course = model.courses.find((item) => item.course.slug === question.courseSlug);
  return Boolean(
    course &&
    instructorCanReadCourse(persona, course) &&
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.QUESTION_READ),
  );
}
export function questionUses(model: InstructorModel, revisionId: string): QuestionUse[] {
  const uses: QuestionUse[] = [
    ...ARCHIVED_QUESTION_USES.filter((item) => item.revisionIds.includes(revisionId)),
  ];
  for (const definition of model.standaloneAssessments) {
    for (const revision of definition.revisions)
      if (revision.questionRevisionIds.includes(revisionId))
        uses.push({
          id: revision.id,
          title: revision.title,
          kind: QUESTION_USE_KINDS.STANDALONE,
          assessmentId: definition.id,
          revisionIds: [...revision.questionRevisionIds],
          versionNumber: revision.number,
        });
  }
  for (const course of model.courses) {
    for (const assessment of course.versioning.assessments) {
      if (course.versioning.draft && assessment.questionRevisionIds.includes(revisionId))
        uses.push({
          id: `${course.versioning.draft.id}:${assessment.id}`,
          courseSlug: course.course.slug,
          title: assessment.title,
          kind: QUESTION_USE_KINDS.ASSESSMENT,
          assessmentId: assessment.id,
          revisionIds: assessment.questionRevisionIds,
          versionNumber: course.versioning.draft.number,
        });
    }
    for (const version of course.versioning.history) {
      for (const assessment of version.content.assessments) {
        if (!assessment.questionRevisionIds.includes(revisionId)) continue;
        uses.push({
          id: `${version.id}:${assessment.id}`,
          courseSlug: course.course.slug,
          title: assessment.title,
          kind: QUESTION_USE_KINDS.EDITION,
          revisionIds: assessment.questionRevisionIds,
          versionNumber: version.number,
        });
        for (const reference of course.versioning.references.filter(
          (ref) => ref.versionId === version.id && ref.kind === VERSION_REFERENCE_KINDS.ATTEMPT,
        ))
          uses.push({
            id: `${reference.id}:${assessment.id}`,
            courseSlug: course.course.slug,
            title: reference.label,
            kind: QUESTION_USE_KINDS.ATTEMPT,
            revisionIds: assessment.questionRevisionIds,
            versionNumber: version.number,
          });
      }
    }
  }
  return uses;
}
export function resolveQuestionRevision(
  model: InstructorModel,
  id: string,
): { question: AuthoredQuestion; revision: AuthoredRevision } | undefined {
  for (const question of model.questionBank) {
    const revision = question.revisions.find((item) => item.id === id);
    if (revision) return { question, revision };
  }
  return undefined;
}

export function questionRevisionFrozen(model: InstructorModel, revisionId: string): boolean {
  return Boolean(
    resolveQuestionRevision(model, revisionId)?.revision.sealed || questionUses(model, revisionId).length,
  );
}
