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
import type { BankCommand } from "./questionBank.types";
import { BANK_ACTIONS, BANK_ID_PREFIX } from "./questionBank.constants";

export function canWriteQuestionBank(
  persona: InstructorPersona,
  bank: OwnedQuestionBank,
  userId?: string,
): boolean {
  return (
    !bank.archived &&
    canReadQuestionBank(persona, bank, userId) &&
    Boolean(userId && (bank.ownerId === userId || bank.writerIds.includes(userId))) &&
    [P.PERSONAL, P.INSTRUCTOR, P.UNRELATED].some((value) => value === persona)
  );
}

export function canReadQuestionBank(
  persona: InstructorPersona,
  bank: OwnedQuestionBank,
  userId?: string,
): boolean {
  return (
    (persona === P.PERSONAL && bank.scope === S.PERSONAL && bank.ownerId === userId) ||
    ([P.INSTRUCTOR, P.READER].some((value) => value === persona) && bank.scope === S.ACADEMY) ||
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
    id: `${BANK_ID_PREFIX}${model.contentNamespace ? `${model.contentNamespace}:` : ""}${model.questionBanks.length + 1}`,
    ownerId: actor.userId,
    scope: actor.persona === P.PERSONAL ? S.PERSONAL : actor.persona === P.UNRELATED ? S.RESEARCH : S.ACADEMY,
    name: command.name.trim(),
    subject: command.subject.trim(),
    revision: 1,
    archived: false,
    writerIds: [],
  };
  return { ok: true, model: { ...model, questionBanks: [...model.questionBanks, bank] } };
}

export function applyBankCommand(
  model: InstructorModel,
  command: BankCommand,
  actor: InstructorActor,
): InstructorResult {
  const bank = model.questionBanks.find(
    (item) =>
      item.id === command.bankId &&
      item.ownerId === actor.userId &&
      canWriteQuestionBank(actor.persona, item, actor.userId),
  );
  if (!bank) return { ok: false, error: E.NOT_FOUND };
  if (bank.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  if (command.kind === BANK_ACTIONS.RENAME && (!command.name.trim() || !command.subject.trim()))
    return { ok: false, error: E.REQUIRED };
  const next =
    command.kind === BANK_ACTIONS.ARCHIVE
      ? { ...bank, archived: true, revision: bank.revision + 1 }
      : { ...bank, name: command.name.trim(), subject: command.subject.trim(), revision: bank.revision + 1 };
  return {
    ok: true,
    model: { ...model, questionBanks: model.questionBanks.map((item) => (item === bank ? next : item)) },
  };
}
