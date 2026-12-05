import {
  INSTRUCTOR_PERSONAS as P,
  INSTRUCTOR_SCOPES as S,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
} from "../model/instructor.constants";
import type {
  InstructorActor,
  InstructorModel,
  InstructorPersona,
  InstructorResult,
} from "../model/instructor.types";
import type { CreateQuestionBank, OwnedQuestionBank } from "./questionBank.types";

export function canReadQuestionBank(
  persona: InstructorPersona,
  bank: OwnedQuestionBank,
  userId?: string,
): boolean {
  return (
    (persona === P.PERSONAL && bank.scope === S.PERSONAL && bank.ownerId === userId) ||
    (persona === P.INSTRUCTOR && bank.scope === S.ACADEMY) ||
    (persona === P.UNRELATED && bank.scope === S.RESEARCH)
  );
}
export function createQuestionBank(
  model: InstructorModel,
  command: CreateQuestionBank,
  actor: InstructorActor,
): InstructorResult {
  if (![P.PERSONAL, P.INSTRUCTOR, P.UNRELATED].some((persona) => persona === actor.persona) || !actor.userId)
    return { ok: false, error: E.FORBIDDEN };
  if (!command.name.trim() || !command.subject.trim()) return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  const bank: OwnedQuestionBank = {
    id: `personal-bank-${model.questionBanks.length + 1}`,
    ownerId: actor.userId,
    scope: actor.persona === P.PERSONAL ? S.PERSONAL : actor.persona === P.UNRELATED ? S.RESEARCH : S.ACADEMY,
    name: command.name.trim(),
    subject: command.subject.trim(),
    revision: 1,
  };
  return { ok: true, model: { ...model, questionBanks: [...model.questionBanks, bank] } };
}
