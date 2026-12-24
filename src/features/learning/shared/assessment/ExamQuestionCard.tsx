"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { BOOLEAN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import type { PaperQuestion, RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { Check, Flag } from "@/ui/icons/lucide";
import { StructuredResponseInput } from "./StructuredResponseInput";
import { questionAnchor } from "./examPaging";

const TRUE_ID = BOOLEAN_OPTIONS[0]?.id;

// Options are lettered A, B, C… as on a printed paper.
const LETTER_A = 65;
const optionLetter = (index: number) => String.fromCharCode(LETTER_A + index);

const OPTION_TONES = {
  ON: "border-brand bg-info-subtle",
  OFF: "border-border bg-surface hover:border-border-strong hover:bg-surface-hover",
} as const;
const LETTER_TONES = {
  ON: "border-brand bg-brand text-on-brand",
  OFF: "border-border bg-surface text-fg-muted",
} as const;

/**
 * One question of an open paper, on its own card: its number, the taker's flag, the prompt, and
 * the answer. Choices are whole-row cards over native radio or checkbox inputs, so the keyboard
 * and screen readers behave as on any form.
 */
export function ExamQuestionCard({
  question,
  index,
  total,
  response,
  flagged,
  note,
  disabled,
  onChange,
  onToggleFlag,
}: {
  question: PaperQuestion;
  index: number;
  total: number;
  response: RuntimeResponse;
  flagged: boolean;
  /** A short note under the question's header, such as an answer replaced by a newer one. */
  note?: string | undefined;
  disabled: boolean;
  onChange: (value: RuntimeResponse) => void;
  onToggleFlag: () => void;
}) {
  const t = useTranslations("learnerRounds.exam");
  const multi = question.kind === QUESTION_KINDS.MULTI_CHOICE;
  const isTruth = question.kind === QUESTION_KINDS.TRUE_FALSE;
  // True/false choices are words of the page, not text of the paper.
  const optionText = (option: { id: string; text: string }) =>
    isTruth ? t(option.id === TRUE_ID ? "true" : "false") : option.text;
  const anchor = questionAnchor(index);
  const promptId = `${anchor}-prompt`;
  const hintId = `${anchor}-hint`;
  return (
    <article
      id={anchor}
      aria-labelledby={promptId}
      className="min-w-0 scroll-mt-32 rounded-card border border-border bg-surface p-5 sm:p-7"
    >
      {question.sectionTitle ? (
        <p className="mb-4 border-b border-border pb-3 text-base font-semibold break-words">
          {question.sectionTitle}
        </p>
      ) : null}
      <header className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-fg-muted">
          {t("questionOf", { number: index + 1, total })}
          {flagged ? (
            <span className="ml-2 inline-flex items-center gap-1 text-warning">
              <Icon icon={Flag} size="xsm" />
              {t("flagged")}
            </span>
          ) : null}
        </p>
        <ToggleButton
          size="sm"
          icon={<Icon icon={Flag} />}
          label={t(flagged ? "unflag" : "flag")}
          isPressed={flagged}
          onPressedChange={onToggleFlag}
        />
      </header>

      {note ? (
        <p role="status" className="mt-3 rounded-control bg-info-subtle px-3 py-2 text-sm">
          {note}
        </p>
      ) : null}
      {question.passage ? (
        <blockquote className="mt-4 rounded-control bg-canvas p-4 text-sm leading-relaxed whitespace-pre-wrap">
          <MathText text={question.passage} />
        </blockquote>
      ) : null}
      <h2 id={promptId} className="mt-4 text-lg leading-relaxed font-semibold whitespace-pre-wrap">
        <MathText text={question.prompt} />
      </h2>

      <div className="mt-5">
        {question.statements ? (
          <StatementGroup
            question={question}
            statements={question.statements}
            response={response}
            promptId={promptId}
            disabled={disabled}
            onChange={onChange}
          />
        ) : question.matching || question.ordering ? (
          <StructuredResponseInput
            question={question}
            response={response}
            onChange={onChange}
            disabled={disabled}
          />
        ) : question.options.length ? (
          // Named by the visible prompt, so a screen reader does not read the question twice.
          <fieldset className="min-w-0" aria-labelledby={promptId} aria-describedby={hintId}>
            <p id={hintId} className="mb-3 text-xs text-fg-muted">
              {t(multi ? "pickMany" : "pickOne")}
            </p>
            <ul className="flex flex-col gap-2.5">
              {question.options.map((option, i) => {
                const on = response.selectedOptionIds.includes(option.id);
                const letter = optionLetter(i);
                return (
                  <li key={option.id}>
                    <label
                      className={`relative flex min-w-0 cursor-pointer items-center gap-3 rounded-control border px-4 py-3 transition-colors duration-fast has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                        on ? OPTION_TONES.ON : OPTION_TONES.OFF
                      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                    >
                      <input
                        type={multi ? "checkbox" : "radio"}
                        name={question.revisionId}
                        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                        checked={on}
                        disabled={disabled}
                        onChange={(event) =>
                          onChange({
                            ...response,
                            selectedOptionIds: multi
                              ? event.target.checked
                                ? [...response.selectedOptionIds, option.id]
                                : response.selectedOptionIds.filter((id) => id !== option.id)
                              : [option.id],
                          })
                        }
                      />
                      <span
                        aria-hidden
                        className={`flex size-8 shrink-0 items-center justify-center rounded-control border text-sm font-semibold transition-colors duration-fast ${
                          on ? LETTER_TONES.ON : LETTER_TONES.OFF
                        }`}
                      >
                        {on && multi ? <Icon icon={Check} size="sm" /> : letter}
                      </span>
                      <span className="min-w-0 flex-1 text-base break-words">
                        <span className="sr-only">{letter}. </span>
                        <MathText text={optionText(option)} />
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ) : (
          <TextArea
            label={t("yourAnswer")}
            value={response.text}
            onChange={(text) => onChange({ ...response, text })}
            isDisabled={disabled}
          />
        )}
      </div>
    </article>
  );
}

const TRUTH_VALUES = [true, false] as const;

/**
 * A true/false group: each statement is answered on its own, and one left alone stays unanswered
 * (it is not "false"). Native radios per statement, so the keyboard moves within a statement.
 */
function StatementGroup({
  question,
  statements,
  response,
  promptId,
  disabled,
  onChange,
}: {
  question: PaperQuestion;
  statements: NonNullable<PaperQuestion["statements"]>;
  response: RuntimeResponse;
  promptId: string;
  disabled: boolean;
  onChange: (value: RuntimeResponse) => void;
}) {
  const t = useTranslations("learnerRounds.exam");
  const answers = response.statementAnswers ?? [];
  function pick(statementId: string, value: boolean) {
    onChange({
      ...response,
      statementAnswers: [...answers.filter((a) => a.statementId !== statementId), { statementId, value }],
    });
  }
  return (
    <fieldset className="min-w-0" aria-labelledby={promptId}>
      <p className="mb-3 text-xs text-fg-muted">{t("pickTruth")}</p>
      <ul className="flex flex-col gap-2.5">
        {statements.map((statement, i) => {
          const current = answers.find((a) => a.statementId === statement.id)?.value;
          const letter = optionLetter(i).toLowerCase();
          return (
            <li
              key={statement.id}
              className="flex min-w-0 flex-col gap-3 rounded-control border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center"
            >
              <span className="min-w-0 flex-1 text-base break-words">
                <span className="font-semibold">{letter}) </span>
                <MathText text={statement.text} />
              </span>
              <span
                role="radiogroup"
                aria-label={t("statementOf", { letter })}
                className="flex shrink-0 gap-2"
              >
                {TRUTH_VALUES.map((value) => {
                  const on = current === value;
                  return (
                    <label
                      key={String(value)}
                      className={`relative flex min-w-20 cursor-pointer items-center justify-center rounded-control border px-3 py-1.5 text-sm font-medium transition-colors duration-fast has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                        on ? LETTER_TONES.ON : OPTION_TONES.OFF
                      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                    >
                      <input
                        type="radio"
                        name={`${question.revisionId}-${statement.id}`}
                        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                        checked={on}
                        disabled={disabled}
                        onChange={() => pick(statement.id, value)}
                      />
                      {t(value ? "true" : "false")}
                    </label>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
