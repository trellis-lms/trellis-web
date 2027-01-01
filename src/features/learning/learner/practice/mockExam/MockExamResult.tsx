"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { MOCK_KINDS, MOCK_MARKS } from "@/entities/learning/selfStudy/mockExam.constants";
import type {
  MockExam,
  MockExamAnswer,
  MockExamQuestion,
} from "@/entities/learning/selfStudy/mockExam.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { ArrowLeft, Check, RotateCcw } from "@/ui/icons/lucide";

const MARK_BADGES = {
  [MOCK_MARKS.CORRECT]: "success",
  [MOCK_MARKS.PARTIAL]: "warning",
  [MOCK_MARKS.WRONG]: "error",
  [MOCK_MARKS.SELF_CHECK]: "neutral",
} as const;

const LETTER_A = 65;
const letterOf = (index: number) => String.fromCharCode(LETTER_A + index);

/** A marked paper: the score, then each question with what was given, the key and why. */
export function MockExamResult({
  exam,
  isStarting,
  onBack,
  onRetryWrong,
}: {
  exam: MockExam;
  isStarting: boolean;
  onBack: () => void;
  onRetryWrong: () => void;
}) {
  const t = useTranslations("selfStudy.mock"),
    locale = useLocale() as Locale;
  const answers = new Map(exam.answers.map((answer) => [answer.questionId, answer]));
  const hasWrong = exam.questions.some(
    (question) => question.mark === MOCK_MARKS.WRONG || question.mark === MOCK_MARKS.PARTIAL,
  );
  const selfChecks = exam.questions.length - (exam.markedCount ?? 0);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:p-6">
        <h2 className="text-lg font-semibold">{t("result")}</h2>
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {exam.score === undefined || exam.score === null ? null : (
            <PaperScore score={exam.score} maximum={GRADE_SCALE} className="text-2xl" />
          )}
          <span className="text-sm text-fg-muted">
            {exam.markedCount ? (
              <>
                {t("rightLine", { right: exam.rightCount ?? 0, marked: exam.markedCount })}
                {selfChecks ? ` · ${t("selfCheckLine", { count: selfChecks })}` : null}
              </>
            ) : (
              t("essaySaved")
            )}
          </span>
        </p>
        {exam.submittedAt ? (
          <p className="text-xs text-fg-muted">
            {t("handedIn", { date: formatDateTime(exam.submittedAt, locale) })}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {hasWrong ? (
            <Button
              variant="primary"
              label={t("retryWrong")}
              icon={<Icon icon={RotateCcw} size="sm" />}
              isLoading={isStarting}
              onClick={onRetryWrong}
            />
          ) : null}
          <Button
            variant="secondary"
            label={t("backToHistory")}
            icon={<Icon icon={ArrowLeft} size="sm" />}
            onClick={onBack}
          />
        </div>
      </section>
      <ol className="flex min-w-0 flex-col gap-3">
        {exam.questions.map((question, index) => (
          <li key={question.id} className="min-w-0 rounded-card border border-border bg-surface p-4 sm:p-6">
            <Marked question={question} number={index + 1} answer={answers.get(question.id)} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function Marked({
  question,
  number,
  answer,
}: {
  question: MockExamQuestion;
  number: number;
  answer: MockExamAnswer | undefined;
}) {
  const t = useTranslations("selfStudy.mock");
  const mark = question.mark ?? MOCK_MARKS.SELF_CHECK;
  const isStatements = question.kind === MOCK_KINDS.STATEMENTS;
  const isTyped = question.kind === MOCK_KINDS.FILL_BLANK || question.kind === MOCK_KINDS.ESSAY;
  const truth = (value: boolean) => t(value ? "true" : "false");

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-fg-muted">{t("question", { number })}</p>
        <Badge variant={MARK_BADGES[mark]} label={t(`marks.${mark}`)} />
      </div>
      <p className="text-base font-semibold break-words whitespace-pre-wrap">
        <MathText text={question.prompt} />
      </p>
      {question.choices.length ? (
        <ul className="flex flex-col gap-2">
          {question.choices.map((choice, index) => {
            const isChosen = answer?.choiceIds.includes(choice.id) ?? false;
            const said = answer?.statements.find((item) => item.choiceId === choice.id)?.value;
            return (
              <li
                key={choice.id}
                className={`flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-control border px-3 py-2 ${
                  !isStatements && choice.correct ? "border-success bg-success-subtle" : "border-border"
                }`}
              >
                <span className="min-w-0 flex-1 basis-40 break-words">
                  <span className="font-semibold">
                    {isStatements ? `${letterOf(index).toLowerCase()}) ` : `${letterOf(index)}. `}
                  </span>
                  <MathText text={choice.text} />
                </span>
                {isStatements ? (
                  <span className="text-sm text-fg-muted">
                    {t("statementLine", {
                      key: truth(Boolean(choice.correct)),
                      given: said === undefined ? t("noAnswer") : truth(said),
                    })}
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-sm">
                    {isChosen ? <Badge variant="info" label={t("yours")} /> : null}
                    {choice.correct ? (
                      <span className="inline-flex items-center gap-1 text-success">
                        <Icon icon={Check} size="sm" />
                        {t("keyed")}
                      </span>
                    ) : null}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      {isTyped ? (
        <dl className="flex min-w-0 flex-col gap-2 text-sm">
          <div>
            <dt className="text-fg-muted">{t("yourAnswer")}</dt>
            <dd className="break-words whitespace-pre-wrap">{answer?.text.trim() || t("noAnswer")}</dd>
          </div>
          {question.answer ? (
            <div>
              <dt className="text-fg-muted">{t("modelAnswer")}</dt>
              <dd className="break-words whitespace-pre-wrap">
                <MathText text={question.answer} />
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {question.explanation ? (
        <div className="rounded-control bg-canvas p-3 text-sm">
          <p className="font-medium">
            {t(question.kind === MOCK_KINDS.ESSAY ? "modelAnswer" : "explanation")}
          </p>
          <p className="mt-1 break-words whitespace-pre-wrap">
            <MathText text={question.explanation} />
          </p>
        </div>
      ) : null}
    </div>
  );
}
