"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { QUESTION_MAX_OPTIONS } from "@/entities/instructor/questions/questionAuthoring.constants";
import type { QuestionFormValue } from "@/entities/instructor/questions/questionAuthoring.types";
import { BOOLEAN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";

/** The options of a choice question and which of them are right. */
export function ChoiceOptionsEditor({
  value,
  onChange,
  isDisabled = false,
  isStatementSet = false,
}: {
  value: QuestionFormValue;
  onChange: (value: Partial<QuestionFormValue>) => void;
  isDisabled?: boolean;
  /** The rows are statements judged true or false, not options to choose from. */
  isStatementSet?: boolean;
}) {
  const t = useTranslations("instructor.questions"),
    tLive = useTranslations("instructor.live");
  // True/false options are stored in English; they read in the user's language.
  const isBoolean = value.kind === QUESTION_KINDS.TRUE_FALSE;
  const textOf = (option: { id: string; text: string }) =>
    isBoolean ? tLive(option.id === BOOLEAN_OPTIONS[0]?.id ? "true" : "false") : option.text;
  function move(id: string, offset: number) {
    const options = [...value.options];
    const from = options.findIndex((item) => item.id === id);
    const to = from + offset;
    const option = options[from];
    if (!option || to < 0 || to >= options.length) return;
    options.splice(from, 1);
    options.splice(to, 0, option);
    onChange({ options });
  }
  return (
    <fieldset className="min-w-0 rounded-control border border-border p-4">
      <legend className="px-2 text-sm font-semibold">
        {isStatementSet ? tLive("statements") : t("options")}
      </legend>
      <p className="mb-3 text-xs text-fg-muted">
        {isStatementSet ? tLive("statementsNote") : t("optionsNote")}
      </p>
      <ol className="space-y-3">
        {value.options.map((option, index) => (
          <li key={option.id} className="min-w-0 rounded-control bg-canvas p-3">
            <TextInput
              size="sm"
              label={
                isStatementSet
                  ? tLive("statementNumber", { number: index + 1 })
                  : t("optionNumber", { number: index + 1 })
              }
              value={textOf(option)}
              onChange={(text) =>
                onChange({
                  options: value.options.map((item) => (item.id === option.id ? { ...item, text } : item)),
                })
              }
              isDisabled={isDisabled || isBoolean}
            />
            <div className="mt-2 flex flex-wrap gap-1">
              <Button
                variant="ghost"
                size="sm"
                label={
                  isStatementSet
                    ? tLive("moveStatementUp", { number: index + 1 })
                    : t("moveUp", { number: index + 1 })
                }
                isDisabled={isDisabled || value.kind === QUESTION_KINDS.TRUE_FALSE || index === 0}
                onClick={() => move(option.id, -1)}
              />
              <Button
                variant="ghost"
                size="sm"
                label={
                  isStatementSet
                    ? tLive("moveStatementDown", { number: index + 1 })
                    : t("moveDown", { number: index + 1 })
                }
                isDisabled={
                  isDisabled || value.kind === QUESTION_KINDS.TRUE_FALSE || index === value.options.length - 1
                }
                onClick={() => move(option.id, 1)}
              />
              <Button
                variant="ghost"
                size="sm"
                label={
                  isStatementSet
                    ? tLive("removeStatement", { number: index + 1 })
                    : t("removeOption", { number: index + 1 })
                }
                isDisabled={isDisabled || value.kind === QUESTION_KINDS.TRUE_FALSE}
                onClick={() =>
                  onChange({
                    options: value.options.filter((item) => item.id !== option.id),
                    correctOptionId: value.correctOptionId === option.id ? "" : value.correctOptionId,
                    correctOptionIds: value.correctOptionIds?.filter((id) => id !== option.id),
                  })
                }
              />
            </div>
          </li>
        ))}
      </ol>
      <Button
        className="mt-3"
        variant="secondary"
        size="sm"
        label={isStatementSet ? tLive("addStatement") : t("addOption")}
        isDisabled={
          isDisabled ||
          value.kind === QUESTION_KINDS.TRUE_FALSE ||
          value.options.length >= QUESTION_MAX_OPTIONS
        }
        onClick={() => {
          let number = value.nextOptionNumber;
          while (value.options.some((item) => item.id === `new-option-${number}`)) number += 1;
          onChange({
            options: [...value.options, { id: `new-option-${number}`, text: "" }],
            nextOptionNumber: number + 1,
          });
        }}
      />
      <div className="mt-4">
        {value.kind === QUESTION_KINDS.MULTI_CHOICE ? (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">
              {isStatementSet ? tLive("trueStatements") : t("multipleKeys")}
            </legend>
            {value.options.map((option) => (
              <CheckboxInput
                key={option.id}
                size="sm"
                label={textOf(option) || t("noAnswer")}
                value={(value.correctOptionIds ?? []).includes(option.id)}
                isDisabled={isDisabled}
                onChange={(checked) =>
                  onChange({
                    correctOptionIds: checked
                      ? [...(value.correctOptionIds ?? []), option.id]
                      : (value.correctOptionIds ?? []).filter((id) => id !== option.id),
                  })
                }
              />
            ))}
          </fieldset>
        ) : (
          <Selector
            label={t("correctAnswer")}
            value={value.correctOptionId}
            placeholder={t("selectAnswer")}
            options={value.options.map((option, index) => ({
              value: option.id,
              label: textOf(option).trim() || t("optionNumber", { number: index + 1 }),
            }))}
            onChange={(correctOptionId) => onChange({ correctOptionId })}
            isDisabled={isDisabled}
          />
        )}
      </div>
    </fieldset>
  );
}
