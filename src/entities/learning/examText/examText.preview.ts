import { applyQuestionCommand } from "@/entities/instructor/questions/questionAuthoring.preview";
import { QUESTION_ACTIONS } from "@/entities/instructor/questions/questionAuthoring.constants";
import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type {
  InstructorActor,
  InstructorError,
  InstructorModel,
} from "@/entities/instructor/model/instructor.types";
import { createFirstBank } from "@/entities/instructor/questions/questionBank.preview";
import type { CreateQuestionBank } from "@/entities/instructor/questions/questionBank.types";
import { publishStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import { DEFINITION_ACTIONS } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { mapExamToBank } from "./examText.bank";
import { EXAM_CREATION_KEY_PREFIX, EXAM_SAVE_ERRORS } from "./examText.constants";
import type { ExamBankIssue, ExamQuestion } from "./examText.types";

export type SaveExamCommand = {
  /** Identifies one builder session, so saving the same text twice does not copy its questions. */
  draftId: string;
  bankId: string;
  /** The bank to make for a teacher who has none yet. */
  newBank?: CreateQuestionBank;
  /** Criterion an essay is graded on. */
  rubricLabel?: string;
  assessmentId: string | null;
  expectedRevision: number;
  title: string;
  subject: string;
  questions: ExamQuestion[];
};
export type SaveExamResult =
  | { ok: true; model: InstructorModel; assessmentId: string }
  | { ok: false; error: InstructorError | typeof EXAM_SAVE_ERRORS.QUESTIONS; issues?: ExamBankIssue[] };

/** FNV-1a: only to tell two versions of the same question apart inside an idempotency key. */
function fingerprint(value: string) {
  let hash = 0x811c9dc5;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash.toString(36);
}

/**
 * Adds the exam's questions to the bank, then publishes a standalone assessment over them. Either
 * the whole thing lands or the model is left untouched. Duration and attempts are not part of the
 * definition (a session carries them), so the builder's `ExamInfo` is not read here.
 */
export function saveExamAssessment(
  model: InstructorModel,
  command: SaveExamCommand,
  actor: InstructorActor,
): SaveExamResult {
  const first = !command.bankId && command.newBank ? createFirstBank(model, command.newBank, actor) : null;
  const start = first?.model ?? model;
  const bank = start.questionBanks.find((item) => item.id === (first?.bankId ?? command.bankId));
  if (!bank) return { ok: false, error: E.NOT_FOUND };
  const mapping = mapExamToBank(command.questions, command.subject.trim() || bank.subject);
  if (mapping.issues.length || !mapping.items.length)
    return { ok: false, error: EXAM_SAVE_ERRORS.QUESTIONS, issues: mapping.issues };
  let next = start;
  const revisionIds: string[] = [];
  for (const { question, payload } of mapping.items) {
    const created = applyQuestionCommand(
      next,
      {
        kind: QUESTION_ACTIONS.CREATE,
        bankId: bank.id,
        creationKey: `${EXAM_CREATION_KEY_PREFIX}:${command.draftId}:${question.key}:${fingerprint(JSON.stringify(payload))}`,
        value: {
          ...payload,
          points: String(payload.points),
          acceptedAnswersText: payload.acceptedAnswers.join("\n"),
          nextOptionNumber: payload.options.length + 1,
        },
      },
      actor,
    );
    if (!created.ok) return { ok: false, error: created.error };
    next = created.model;
    revisionIds.push(created.revisionId);
  }
  const published = publishStandaloneAssessment(
    next,
    {
      kind: DEFINITION_ACTIONS.PUBLISH,
      assessmentId: command.assessmentId,
      expectedRevision: command.expectedRevision,
      bankId: bank.id,
      title: command.title,
      questionRevisionIds: revisionIds,
      questionPoints: mapping.items.map((item) => item.question.points),
      rubricLabel: command.rubricLabel ?? "",
    },
    actor,
  );
  if (!published.ok) return { ok: false, error: published.error };
  const assessmentId =
    command.assessmentId ??
    published.model.standaloneAssessments.find(
      (item) => !model.standaloneAssessments.some((known) => known.id === item.id),
    )?.id;
  return assessmentId ? { ok: true, model: published.model, assessmentId } : { ok: false, error: E.FAILURE };
}
