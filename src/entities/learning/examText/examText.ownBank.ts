import type { InstructorActor, InstructorModel } from "@/entities/instructor/model/instructor.types";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { scoreUnits } from "@/entities/learning/assessment/scoring";
import { examRevisionToText } from "./examText.fromExam";
import { parseExamText } from "./examText.parser";
import type { ExamBankEntry, ExamKeywordLocale } from "./examText.types";

/**
 * The teacher's own bank questions, each written as exam text so the editor can take it in. A kind
 * the text format cannot hold (matching, ordering) is left out.
 */
export function ownBankEntries(
  model: InstructorModel,
  actor: InstructorActor,
  keywords: ExamKeywordLocale,
): ExamBankEntry[] {
  const banks = new Map(
    model.questionBanks
      .filter((bank) => canWriteQuestionBank(actor.persona, bank, actor.userId))
      .map((bank) => [bank.id, bank.name]),
  );
  return model.questionBank.flatMap((item) => {
    const bank = item.bankId ? banks.get(item.bankId) : undefined;
    const revision = item.revisions.at(-1);
    if (!item.bankId || bank === undefined || !revision) return [];
    const units = scoreUnits(revision.payload.points) ?? 0;
    const { text } = examRevisionToText(model, [revision.id], { [revision.id]: units }, keywords);
    const question = parseExamText(text).questions[0];
    return question
      ? [{ id: item.id, bankId: item.bankId, bank, topic: revision.payload.topic ?? "", question }]
      : [];
  });
}
