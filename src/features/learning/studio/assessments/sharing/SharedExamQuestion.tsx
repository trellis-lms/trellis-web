"use client";

import { useTranslations } from "next-intl";
import type { ReadExam } from "@/entities/questionSetSharing/questionSetSharing.api";
import { MathText } from "@/features/learning/shared/math/MathText";

type Question = NonNullable<ReadExam["sections"]>[number]["questions"][number];

// Options are lettered A, B, C… as on the printed paper.
const LETTER_A = 65;

/** One question as it is asked: the server sends no answer and no explanation to a reader. */
export function SharedExamQuestion({ question, number }: { question: Question; number: number }) {
  const t = useTranslations("examSharing.view");
  const { content } = question;
  const lists = [
    content.options,
    content.statements,
    content.leftEntries,
    content.rightEntries,
    content.items,
  ].flatMap((entries) => (entries?.length ? [entries] : []));
  return (
    <li className="min-w-0 py-5">
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold">{t("question", { number })}</span>
        <span className="text-xs text-fg-muted">{t("points", { points: question.points })}</span>
      </p>
      <p className="mt-2 text-base leading-relaxed break-words whitespace-pre-wrap">
        <MathText text={question.prompt} />
      </p>
      {lists.map((entries, list) => (
        <ul key={list} className="mt-3 flex flex-col gap-2 text-sm">
          {entries.map((entry, index) => (
            <li key={entry.id} className="flex min-w-0 gap-2">
              <span className="font-semibold">{String.fromCharCode(LETTER_A + index)}.</span>
              <span className="min-w-0 break-words">
                <MathText text={entry.text ?? ""} />
              </span>
            </li>
          ))}
        </ul>
      ))}
    </li>
  );
}
