"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { Check, Flag } from "@/ui/icons/lucide";
import { StructuredResponseInput } from "./StructuredResponseInput";
import type { ActiveAttempt } from "./useAttemptWork";
import { questionAnchor } from "./examPaging";

type ExamQuestion = NonNullable<ActiveAttempt["questions"]>[number];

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
  disabled,
  onChange,
  onToggleFlag,
}: {
  question: ExamQuestion;
  index: number;
  total: number;
  response: RuntimeResponse;
  flagged: boolean;
  disabled: boolean;
  onChange: (value: RuntimeResponse) => void;
  onToggleFlag: () => void;
}) {
  const t = useTranslations("learnerRounds.exam");
  const multi = question.kind === QUESTION_KINDS.MULTI_CHOICE;
  const anchor = questionAnchor(index);
  const promptId = `${anchor}-prompt`;
  const hintId = `${anchor}-hint`;
  return (
    <article
      id={anchor}
      aria-labelledby={promptId}
      className="min-w-0 scroll-mt-32 rounded-card border border-border bg-surface p-5 sm:p-7"
    >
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

      {question.passage ? (
        <blockquote className="mt-4 rounded-control bg-canvas p-4 text-sm leading-relaxed whitespace-pre-wrap">
          <MathText text={question.passage} />
        </blockquote>
      ) : null}
      <h2 id={promptId} className="mt-4 text-lg leading-relaxed font-semibold whitespace-pre-wrap">
        <MathText text={question.prompt} />
      </h2>

      <div className="mt-5">
        {question.matching || question.ordering ? (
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
                        <MathText text={option.text} />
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
