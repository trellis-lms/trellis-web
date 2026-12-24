"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { TRUTH } from "@/entities/learning/examText/examText.games";
import {
  MISTAKE_ANSWER_KINDS,
  MISTAKE_QUESTION_KINDS,
} from "@/entities/learning/mistakes/mistakes.constants";
import type { MistakeAnswer, MistakeQuestion } from "@/entities/learning/mistakes/mistakes.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { optionLetter } from "./mistakes.ui";

/** What the student answered, in the words of the question's own options. */
export function GivenAnswer({ question, answer }: { question: MistakeQuestion; answer: MistakeAnswer }) {
  const t = useTranslations("mistakes.answer");
  if (answer.kind === MISTAKE_ANSWER_KINDS.TEXT) return answer.text.trim() || t("blank");
  if (!answer.optionIds.length) return t("blank");
  return <Options question={question} ids={answer.optionIds} />;
}

/** The answer key of a question. A question marked by the student alone has only its explanation. */
export function RightAnswer({ question }: { question: MistakeQuestion }) {
  if (question.kind === MISTAKE_QUESTION_KINDS.FILL_BLANK) return question.accepted.join(" / ");
  return (
    <Options
      question={question}
      ids={question.options.filter((option) => option.isCorrect).map((option) => option.id)}
    />
  );
}

function Options({ question, ids }: { question: MistakeQuestion; ids: readonly string[] }) {
  const t = useTranslations("mistakes.answer");
  if (question.kind === MISTAKE_QUESTION_KINDS.TRUE_FALSE)
    return t(ids.includes(TRUTH.TRUE) ? "true" : "false");
  return question.options
    .map((option, index) => ({ ...option, letter: optionLetter(index) }))
    .filter((option) => ids.includes(option.id))
    .map((option, index) => (
      <Fragment key={option.id}>
        {index ? "; " : ""}
        {option.letter}. <MathText text={option.text} />
      </Fragment>
    ));
}
