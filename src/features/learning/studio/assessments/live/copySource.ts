import type { ExamView } from "@/entities/questionBank/questionBank.types";

export type CopySource = {
  id: string;
  title: string;
  items: { revisionId: string; prompt: string; points: number }[];
  /** What a new exam made of the questions takes; only the owner of the questions may make one. */
  newExam?: { bankId: string; subject?: string; essayRubricLabel?: string };
  /** Someone else's exam, shared with the reader. */
  isShared?: boolean;
};

export const copySourceOf = (exam: ExamView): CopySource => ({
  id: exam.id,
  title: exam.title,
  items: exam.sections
    .flatMap((section) => section.items)
    .map((item) => ({
      revisionId: item.question.revisionId,
      prompt: item.question.prompt,
      points: item.points,
    })),
  newExam: { bankId: exam.bankId, subject: exam.subject, essayRubricLabel: exam.essayRubricLabel },
});
