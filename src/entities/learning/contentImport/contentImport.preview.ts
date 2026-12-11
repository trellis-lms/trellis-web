import {
  canWriteQuestionBank,
  canReadQuestionBank,
} from "@/entities/instructor/questions/questionBank.preview";
import { applyQuestionCommand } from "@/entities/instructor/questions/questionAuthoring.preview";
import { QUESTION_ACTIONS } from "@/entities/instructor/questions/questionAuthoring.constants";
import {
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_CAPABILITIES,
} from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import type { InstructorModel, InstructorActor } from "@/entities/instructor/model/instructor.types";
import type { ImportCommand, ImportResult, ImportReceipt } from "./contentImport.types";
import { parseContentImport } from "./contentImport.parser";
import { IMPORT_ERRORS as E, IMPORT_LIMITS as L, IMPORT_RECEIPT_PREFIX } from "./contentImport.constants";
function commandSignature(command: ImportCommand) {
  return JSON.stringify([
    command.bankId,
    command.format,
    command.source,
    Object.entries(command.repairs)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, repair]) => [
        id,
        repair.json ?? null,
        repair.points ?? null,
        repair.subject ?? null,
        repair.topic ?? null,
        repair.answer ?? null,
      ]),
    [...command.selectedIds].sort(),
  ]);
}
/** Stage existing typed question commands locally; only the complete, validated batch is committed. */
export function applyContentImport(
  model: InstructorModel,
  command: ImportCommand,
  actor: InstructorActor,
): ImportResult {
  const bank = model.questionBanks.find(
    (b) => b.id === command.bankId && canReadQuestionBank(actor.persona, b, actor.userId),
  );
  if (!bank || !actor.userId || !instructorCan(actor.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ))
    return { ok: false, error: E.ACCESS };
  const signature = commandSignature(command);
  const previous = model.contentImports.find(
    (r) => r.actorId === actor.userId && r.requestId === command.requestId,
  );
  if (previous)
    return previous.signature === signature
      ? { ok: true, model, receipt: previous }
      : { ok: false, error: E.RETRY };
  if (!canWriteQuestionBank(actor.persona, bank, actor.userId)) return { ok: false, error: E.ACCESS };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS || bank.revision !== command.expectedBankRevision)
    return { ok: false, error: E.STALE };
  if (!actor.now || !Number.isFinite(Date.parse(actor.now))) return { ok: false, error: E.CLOCK };
  if (!command.confirmed || !command.requestId.trim()) return { ok: false, error: E.CONFIRM };
  const existing = model.questionBank
    .filter((q) => q.bankId === bank.id)
    .flatMap((q) => q.revisions.at(-1)?.payload ?? []);
  const draft = parseContentImport(command, bank.subject, existing);
  if (draft.issues.length) return { ok: false, error: draft.issues[0]?.code ?? E.STRUCTURE };
  const selected = draft.rows.filter((r) => command.selectedIds.includes(r.id));
  if (
    !selected.length ||
    selected.length !== command.selectedIds.length ||
    new Set(command.selectedIds).size !== selected.length ||
    selected.some((r) => r.issues.length || !r.payload)
  )
    return { ok: false, error: E.SELECTION };
  if (
    model.contentImports.filter((r) => r.actorId === actor.userId).reduce((n, r) => n + r.bytes, 0) +
      draft.bytes >
    L.ACCOUNT_BYTES
  )
    return { ok: false, error: E.QUOTA };
  let next = model;
  const receipt: ImportReceipt = {
    id: `${IMPORT_RECEIPT_PREFIX}${model.contentImports.length + 1}`,
    requestId: command.requestId,
    actorId: actor.userId,
    bankId: bank.id,
    signature,
    questionIds: [],
    bytes: draft.bytes,
    at: actor.now,
  };
  for (const row of selected) {
    if (!row.payload) return { ok: false, error: E.SELECTION };
    const payload = row.payload;
    const result = applyQuestionCommand(
      next,
      {
        kind: QUESTION_ACTIONS.CREATE,
        bankId: bank.id,
        courseSlug: null,
        creationKey: `${receipt.id}:${row.id}`,
        value: {
          ...payload,
          points: String(payload.points),
          acceptedAnswersText: payload.acceptedAnswers.join("\n"),
          nextOptionNumber: payload.options.length + 1,
        },
      },
      actor,
    );
    if (!result.ok) return { ok: false, error: E.SELECTION };
    receipt.questionIds.push(result.questionId);
    next = {
      ...result.model,
      questionBank: result.model.questionBank.map((q) =>
        q.id === result.questionId
          ? {
              ...q,
              revisions: q.revisions.map((r) =>
                r.id === result.revisionId
                  ? {
                      ...r,
                      importSource: {
                        receiptId: receipt.id,
                        localId: row.localId,
                        order: row.order,
                        location: row.location,
                        format: command.format,
                      },
                      at: actor.now ?? r.at,
                    }
                  : r,
              ),
            }
          : q,
      ),
    };
  }
  return { ok: true, model: { ...next, contentImports: [...next.contentImports, receipt] }, receipt };
}
