"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { Check, CircleMinus, Clock, Minus, X } from "@/ui/icons/lucide";
import { markOf, RESULT_MARKS, type ResultMark } from "@/entities/examAttempts/examAttempts.result";
import type { ResultQuestion, ResultSection } from "@/entities/examAttempts/examAttempts.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { ResultAnswer } from "./ResultAnswer";

const MARK_BADGES = {
  [RESULT_MARKS.RIGHT]: "success",
  [RESULT_MARKS.PARTLY]: "warning",
  [RESULT_MARKS.WRONG]: "error",
  [RESULT_MARKS.UNANSWERED]: "neutral",
  [RESULT_MARKS.WAITING]: "info",
} as const satisfies Record<ResultMark, string>;

const anchorOf = (number: number) => `result-question-${number}`;
const MARK_ICONS = {
  [RESULT_MARKS.RIGHT]: Check,
  [RESULT_MARKS.PARTLY]: CircleMinus,
  [RESULT_MARKS.WRONG]: X,
  [RESULT_MARKS.UNANSWERED]: Minus,
  [RESULT_MARKS.WAITING]: Clock,
} as const satisfies Record<ResultMark, unknown>;
const MARK_TONES = {
  [RESULT_MARKS.RIGHT]: "border-success bg-success-subtle",
  [RESULT_MARKS.PARTLY]: "border-border-strong bg-warning-subtle",
  [RESULT_MARKS.WRONG]: "border-danger bg-danger-subtle",
  [RESULT_MARKS.UNANSWERED]: "border-border",
  [RESULT_MARKS.WAITING]: "border-border-strong bg-info-subtle",
} as const satisfies Record<ResultMark, string>;

function MarkBadge({ mark, label }: { mark: ResultMark; label: string }) {
  return (
    <Badge variant={MARK_BADGES[mark]} icon={<Icon icon={MARK_ICONS[mark]} size="xsm" />} label={label} />
  );
}

/** Every question number, with its mark where it is known, jumping to the question. */
export function ResultBoard({ sections }: { sections: readonly ResultSection[] }) {
  const t = useTranslations("learnerRounds.result");
  const questions = sections.flatMap((section) => section.questions);
  if (!questions.length) return null;
  return (
    <nav aria-label={t("board")} className="min-w-0">
      <ol className="flex flex-wrap gap-1.5">
        {questions.map((question, index) => {
          const number = index + 1,
            mark = markOf(question);
          const name = t("question", { number });
          return (
            <li key={question.questionRevisionId}>
              <a
                href={`#${anchorOf(number)}`}
                aria-label={mark ? `${name}: ${t(`marks.${mark}`)}` : name}
                className={`flex h-9 min-w-12 items-center justify-center gap-1 rounded-control border px-2 text-sm font-semibold ${
                  mark ? MARK_TONES[mark] : "border-border"
                }`}
              >
                {number}
                {mark ? <Icon icon={MARK_ICONS[mark]} size="xsm" /> : null}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The paper question by question, in the order the student saw it, with the parts that are open. */
export function LiveResultQuestions({ sections }: { sections: readonly ResultSection[] }) {
  const t = useTranslations("learnerRounds.result");
  const marks = sections.flatMap((section) => section.questions.map(markOf));
  const tally = Object.values(RESULT_MARKS).flatMap((mark) => {
    const count = marks.filter((item) => item === mark).length;
    return count ? [{ mark, count }] : [];
  });
  const isNamed = sections.length > 1;
  const starts = sections.map((_, at) =>
    sections.slice(0, at).reduce((sum, section) => sum + section.questions.length, 0),
  );
  return (
    <section className="min-w-0 space-y-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("byQuestion")}</h2>
        {tally.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("tally")}>
            {tally.map(({ mark, count }) => (
              <li key={mark}>
                <MarkBadge mark={mark} label={t(`tallyOf.${mark}`, { count })} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {sections.map((section, at) => (
        <div key={at} className="min-w-0 space-y-2">
          {isNamed && section.title.trim() ? (
            <h3 className="font-semibold break-words">{section.title}</h3>
          ) : null}
          <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {section.questions.map((question, index) => (
              <li
                key={question.questionRevisionId}
                id={anchorOf((starts[at] ?? 0) + index + 1)}
                className="scroll-mt-20"
              >
                <QuestionResult question={question} number={(starts[at] ?? 0) + index + 1} />
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

function QuestionResult({ question, number }: { question: ResultQuestion; number: number }) {
  const t = useTranslations("learnerRounds.result"),
    tResults = useTranslations("learnerRounds.results");
  const mark = markOf(question);
  return (
    <article className="min-w-0 space-y-3 px-4 py-5 sm:px-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold">{t("question", { number })}</h4>
          {mark ? <MarkBadge mark={mark} label={t(`marks.${mark}`)} /> : null}
        </span>
        {question.points === undefined ? (
          <span className="text-xs text-fg-muted">{t("outOf", { maximum: question.maxPoints })}</span>
        ) : (
          <span className={`text-sm font-semibold ${scoreTone(question.points, question.maxPoints)}`}>
            {tResults("score", { score: question.points, maximum: question.maxPoints })}
          </span>
        )}
      </header>
      <p className="font-medium break-words whitespace-pre-wrap">
        <MathText text={question.prompt} />
      </p>
      <ResultAnswer question={question} />
      {question.feedback ? (
        <div className="rounded-control bg-info-subtle p-3">
          <p className="text-xs font-semibold text-fg-muted">{t("feedback")}</p>
          <p className="mt-1 text-sm break-words whitespace-pre-wrap">{question.feedback}</p>
        </div>
      ) : null}
      {question.explanation ? (
        <div className="rounded-control bg-canvas p-3">
          <p className="text-xs font-semibold text-fg-muted">{t("explanation")}</p>
          <p className="mt-1 text-sm break-words whitespace-pre-wrap">
            <MathText text={question.explanation} />
          </p>
        </div>
      ) : null}
    </article>
  );
}
