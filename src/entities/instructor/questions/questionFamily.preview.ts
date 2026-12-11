import { INSTRUCTOR_OUTCOMES } from "../model/instructor.constants";
import { canWriteQuestionBank } from "./questionBank.preview";
import { resolveQuestionRevision } from "./questionAuthoring.selectors";
import type { InstructorActor, InstructorModel } from "../model/instructor.types";
import type { QuestionFamilyCommand } from "./questionFamily.types";
import {
  PREP_ERRORS as E,
  PREP_IDS,
  PREP_LIMITS,
} from "@/entities/learning/personalization/examPrep.constants";
export function applyQuestionFamily(
  model: InstructorModel,
  command: QuestionFamilyCommand,
  actor: InstructorActor,
) {
  const bank = model.questionBanks.find((b) => b.id === command.bankId),
    existing = command.familyId
      ? model.questionFamilies.find((f) => f.id === command.familyId && f.ownerId === actor.userId)
      : undefined;
  if (
    !bank ||
    !actor.userId ||
    !canWriteQuestionBank(actor.persona, bank, actor.userId) ||
    (command.familyId && !existing)
  )
    return { ok: false as const, error: E.ACCESS };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return { ok: false as const, error: actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT ? E.STALE : E.STATE };
  if ((existing?.revision ?? 0) !== command.expectedRevision) return { ok: false as const, error: E.STALE };
  const refs = [...new Set(command.revisionIds)];
  if (
    !command.confirmed ||
    !command.name.trim() ||
    command.name.length > PREP_LIMITS.TITLE ||
    refs.length < 2 ||
    refs.length > PREP_LIMITS.ITEMS ||
    refs.some((id) => resolveQuestionRevision(model, id)?.question.bankId !== bank.id)
  )
    return { ok: false as const, error: E.REQUIRED };
  const family = {
    id: existing?.id ?? PREP_IDS.FAMILY + model.contentNamespace + ":" + model.questionFamilies.length,
    ownerId: actor.userId,
    bankId: bank.id,
    name: command.name.trim(),
    revision: (existing?.revision ?? 0) + 1,
    revisionIds: refs,
  };
  return {
    ok: true as const,
    model: {
      ...model,
      questionFamilies: [...model.questionFamilies.filter((f) => f.id !== family.id), family],
      questionBank: model.questionBank.map((q) => ({
        ...q,
        revisions: q.revisions.map((r) => (refs.includes(r.id) ? { ...r, sealed: true } : r)),
      })),
    },
  };
}
