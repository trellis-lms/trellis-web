import { QUESTION_USE_KINDS } from "./questionAuthoring.constants";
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
  return false;
}
export function questionUses(model: InstructorModel, revisionId: string): QuestionUse[] {
  const uses: QuestionUse[] = [];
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
