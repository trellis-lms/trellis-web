"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { PAPER_MARKS, type PaperMark } from "@/entities/examPapers/examPapers.constants";
import type { PaperQuestion, TeacherPaper } from "@/entities/examPapers/examPapers.types";
import { paperMarkOf } from "@/entities/examPapers/examPapers.utils";
import { MathText } from "@/features/learning/shared/math/MathText";
import { ResultAnswer } from "@/features/learning/learner/results/live/ResultAnswer";
import { HandScore } from "./HandScore";

const MARK_SQUARE: Record<PaperMark, string> = {
  right: "bg-success-subtle text-success",
  partly: "bg-warning-subtle text-warning",
  wrong: "bg-danger-subtle text-danger",
  unanswered: "bg-surface-hover text-fg-muted",
  pending: "bg-warning-subtle text-warning",
  graded: "bg-info-subtle text-fg-brand",
};
const MARK_BADGES = {
  right: "success",
  partly: "warning",
  wrong: "error",
  unanswered: "neutral",
  pending: "warning",
  graded: "info",
} as const satisfies Record<PaperMark, string>;
const questionAnchor = (number: number) => `question-${number}`;

/** The paper in the order its student saw it, with a strip to jump to a question. */
export function PaperQuestions({ paper, onSaved }: { paper: TeacherPaper; onSaved: () => void }) {
  const t = useTranslations("instructor.grading");
  const starts = paper.sections.map((_, at) =>
    paper.sections.slice(0, at).reduce((sum, section) => sum + section.questions.length, 0),
  );
  const questions = paper.sections.flatMap((section) => section.questions);
  const isNamed = paper.sections.length > 1;
  return (
    <>
      <nav aria-label={t("questionStrip")} className="flex min-w-0 flex-wrap gap-2">
        {questions.map((question, index) => {
          const mark = paperMarkOf(question);
          return (
            <a
              key={question.questionRevisionId}
              href={`#${questionAnchor(index + 1)}`}
              aria-label={t("questionJump", { number: index + 1, state: t(`marks.${mark}`) })}
              className={`flex size-9 items-center justify-center rounded-control text-sm font-semibold ${MARK_SQUARE[mark]}`}
            >
              {index + 1}
            </a>
          );
        })}
      </nav>
      {paper.sections.map((section, at) => (
        <section key={at} className="min-w-0 space-y-3">
          {isNamed && section.title.trim() ? (
            <h2 className="font-semibold break-words">{section.title}</h2>
          ) : null}
          <ol className="flex min-w-0 flex-col gap-4">
            {section.questions.map((question, index) => (
              <Question
                key={question.questionRevisionId}
                paper={paper}
                question={question}
                number={(starts[at] ?? 0) + index + 1}
                onSaved={onSaved}
              />
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}

function Question({
  paper,
  question,
  number,
  onSaved,
}: {
  paper: TeacherPaper;
  question: PaperQuestion;
  number: number;
  onSaved: () => void;
}) {
  const t = useTranslations("instructor.grading"),
    tResult = useTranslations("learnerRounds.result");
  const mark = paperMarkOf(question);
  return (
    <li
      id={questionAnchor(number)}
      className="min-w-0 scroll-mt-4 space-y-3 rounded-card border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-fg-muted">
          {t("questionLabel", { number, max: question.maxPoints })}
        </h3>
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Badge variant={MARK_BADGES[mark]} label={t(`marks.${mark}`)} />
          {mark === PAPER_MARKS.PENDING || question.points === undefined
            ? null
            : t("pointsOf", { score: question.points, max: question.maxPoints })}
        </span>
      </div>
      <p className="text-base leading-relaxed font-medium break-words whitespace-pre-wrap">
        <MathText text={question.prompt} />
      </p>
      <ResultAnswer question={question} isForTeacher />
      {question.explanation ? (
        <div className="rounded-control bg-canvas p-3">
          <p className="text-xs font-semibold text-fg-muted">{tResult("explanation")}</p>
          <p className="mt-1 text-sm break-words whitespace-pre-wrap">
            <MathText text={question.explanation} />
          </p>
        </div>
      ) : null}
      {question.manual ? <HandScore paper={paper} question={question} onSaved={onSaved} /> : null}
    </li>
  );
}
