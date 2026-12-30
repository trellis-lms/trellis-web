"use client";

import { MathText } from "@/features/learning/shared/math/MathText";
import type { MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import { changeQuestionType, setStatement, toggleChoice } from "@/entities/learning/examText/examText.edits";
import type { ExamQuestion, ExamQuestionType } from "@/entities/learning/examText/examText.types";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  MoreHorizontal,
  PenLine,
  Shuffle,
  Trash2,
  TriangleAlert,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { useExamIssueText } from "./ExamIssues";
import { EXAM_PRESENTATION, QUESTION_ACTIONS, type QuestionAction } from "./examBuilder.constants";

const TRUE_FALSE = { TRUE: "true", FALSE: "false" } as const;
const TYPE_ORDER: readonly ExamQuestionType[] = [Q.SINGLE, Q.MULTIPLE, Q.TRUE_FALSE, Q.FILL_BLANK, Q.ESSAY];
/** Controls inside the card handle their own clicks; only a click on the card itself reveals the text. */
const INTERACTIVE =
  "button, input, textarea, a, label, summary, [role='button'], [role='radio'], [role='combobox']";

export function ExamQuestionCard({
  question,
  isActive,
  canMoveUp,
  canMoveDown,
  canSwap,
  hasPoints = true,
  hasSwap = true,
  onChange,
  onAction,
  onReveal,
}: {
  question: ExamQuestion;
  isActive: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canSwap: boolean;
  /** Off for a student's own set, which is for practice and has no marks. */
  hasPoints?: boolean;
  /** Off where there is no bank to swap a question from. */
  hasSwap?: boolean;
  onChange: (next: ExamQuestion) => void;
  onAction: (action: QuestionAction) => void;
  onReveal: (line: number) => void;
}) {
  const t = useTranslations("examBuilder");
  const correct = question.choices.filter((choice) => choice.isCorrect).length;
  const hasIssues = question.issues.length > 0;
  const issueText = useExamIssueText();
  const isChoice = question.choiceKind === "letter";

  const reveal = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
    onReveal(question.startLine);
  };

  return (
    <article
      id={`exam-question-${question.key}`}
      aria-label={t("question.number", { number: question.index + 1 })}
      onClick={reveal}
      className={cn(
        "scroll-mt-16 rounded-card border bg-surface p-4 transition-colors duration-fast md:p-5",
        isActive ? "border-brand" : hasIssues ? "border-warning" : "border-border hover:border-border-strong",
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex h-7 items-center rounded-control px-2.5 text-sm font-semibold",
            isActive ? "bg-brand text-on-brand" : "bg-surface-sunken text-fg",
          )}
        >
          {t("question.number", { number: question.index + 1 })}
        </span>
        <span className="w-44">
          <Selector
            label={t("question.type")}
            isLabelHidden
            size="sm"
            variant="secondary"
            value={question.type ?? ""}
            placeholder={t("question.type")}
            options={TYPE_ORDER.map((type) => ({ value: type, label: t(`types.${type}`) }))}
            onChange={(value) => {
              const type = TYPE_ORDER.find((candidate) => candidate === value);
              if (type) onChange(changeQuestionType(question, type));
            }}
          />
        </span>
        {hasPoints ? (
          <span className="flex items-center gap-1.5">
            <span className="w-20">
              <NumberInput
                label={t("question.points")}
                isLabelHidden
                size="sm"
                value={question.points}
                onChange={(points) => onChange({ ...question, points: Math.max(0, points) })}
              />
            </span>
            <span className="text-sm text-fg-muted">{t("question.pointsUnit")}</span>
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-1">
          <IconButton
            variant="ghost"
            size="sm"
            label={t("question.showInText")}
            tooltip={t("question.showInText")}
            icon={<Icon icon={PenLine} size="sm" />}
            onClick={() => onReveal(question.startLine)}
          />
          {hasSwap ? (
            <IconButton
              variant="ghost"
              size="sm"
              label={t("question.swap")}
              tooltip={t("question.swap")}
              isDisabled={!canSwap}
              icon={<Icon icon={Shuffle} size="sm" />}
              onClick={() => onAction(QUESTION_ACTIONS.SWAP)}
            />
          ) : null}
          <DropdownMenu
            hasChevron={false}
            alignment={EXAM_PRESENTATION.MENU_ALIGNMENT}
            renderTrigger={(props) => (
              <IconButton
                {...props}
                variant="ghost"
                size="sm"
                label={t("question.menu")}
                tooltip={t("question.menu")}
                icon={<Icon icon={MoreHorizontal} size="sm" />}
              />
            )}
            items={[
              {
                label: t("question.duplicate"),
                icon: Copy,
                onClick: () => onAction(QUESTION_ACTIONS.DUPLICATE),
              },
              {
                label: t("question.moveUp"),
                icon: ArrowUp,
                isDisabled: !canMoveUp,
                onClick: () => onAction(QUESTION_ACTIONS.MOVE_UP),
              },
              {
                label: t("question.moveDown"),
                icon: ArrowDown,
                isDisabled: !canMoveDown,
                onClick: () => onAction(QUESTION_ACTIONS.MOVE_DOWN),
              },
              {
                label: t("question.delete"),
                icon: Trash2,
                variant: EXAM_PRESENTATION.DESTRUCTIVE,
                onClick: () => onAction(QUESTION_ACTIONS.DELETE),
              },
            ]}
          />
        </span>
      </header>

      {question.prompt ? (
        <p className="mt-4 text-base leading-relaxed break-words whitespace-pre-wrap text-fg">
          <MathText text={question.prompt} />
        </p>
      ) : null}

      {isChoice ? (
        <>
          <ul className="mt-4 grid gap-2 xl:grid-cols-2">
            {question.choices.map((choice, position) => (
              <li key={`${choice.letter}-${position}`} className="flex min-w-0">
                <button
                  type="button"
                  aria-pressed={choice.isCorrect}
                  onClick={() => onChange(toggleChoice(question, choice.letter))}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-control border px-3 py-2 text-left text-sm transition-colors duration-fast",
                    choice.isCorrect
                      ? "border-success bg-success-subtle text-fg"
                      : "border-border text-fg hover:border-border-strong hover:bg-surface-hover",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      choice.isCorrect ? "bg-success text-on-brand" : "bg-surface-sunken text-fg-muted",
                    )}
                  >
                    {choice.letter}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    <MathText text={choice.text} />
                  </span>
                  {choice.isCorrect ? (
                    <Icon icon={Check} size="sm" className="shrink-0 text-success" />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-fg-subtle">
            {correct > 1 ? t("question.multipleHint", { count: correct }) : t("question.singleHint")}
            {isActive ? ` · ${t("question.markHint")}` : null}
          </p>
        </>
      ) : null}

      {question.choiceKind === "statement" ? (
        <ul className="mt-4 divide-y divide-border rounded-control border border-border">
          {question.choices.map((choice, position) => (
            <li
              key={`${choice.letter}-${position}`}
              className="flex flex-wrap items-center gap-3 px-3 py-2.5"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xs font-semibold text-fg-muted">
                {choice.letter}
              </span>
              <span className="min-w-0 flex-1 basis-48 text-sm break-words text-fg">
                <MathText text={choice.text} />
              </span>
              <SegmentedControl
                size="sm"
                label={t("question.statement", { letter: choice.letter })}
                value={choice.isCorrect ? TRUE_FALSE.TRUE : TRUE_FALSE.FALSE}
                onChange={(value) =>
                  onChange(setStatement(question, choice.letter, value === TRUE_FALSE.TRUE))
                }
              >
                <SegmentedControlItem value={TRUE_FALSE.TRUE} label={t("question.true")} />
                <SegmentedControlItem value={TRUE_FALSE.FALSE} label={t("question.false")} />
              </SegmentedControl>
            </li>
          ))}
        </ul>
      ) : null}

      {question.type === Q.FILL_BLANK ? (
        <div className="mt-4 max-w-md">
          <TextInput
            label={t("question.answer")}
            size="sm"
            value={question.answer ?? ""}
            onChange={(answer) => onChange({ ...question, answer })}
          />
        </div>
      ) : null}

      {question.type === Q.ESSAY ? (
        <p className="mt-4 text-sm text-fg-muted">{t("question.essayHint")}</p>
      ) : null}

      {question.explanation !== null ? (
        <details className="group mt-4 rounded-control bg-surface-sunken px-3 py-2 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-fg-muted">
            <Icon
              icon={ChevronDown}
              size="sm"
              className="-rotate-90 transition-transform duration-fast group-open:rotate-0"
            />
            {t("question.explanation")}
          </summary>
          <p className="mt-2 break-words whitespace-pre-wrap text-fg">
            <MathText text={question.explanation} />
          </p>
        </details>
      ) : null}

      {hasIssues ? (
        <ul className="mt-4 flex flex-col gap-1.5">
          {question.issues.map((issue) => (
            <li key={`${issue.code}-${issue.line}`}>
              <button
                type="button"
                onClick={() => onReveal(issue.line)}
                className="flex items-start gap-2 rounded-control px-2 py-1 text-left text-sm text-fg hover:bg-warning-subtle"
              >
                <Icon icon={TriangleAlert} size="sm" className="mt-0.5 shrink-0 text-warning" />
                <span>
                  <span className="font-medium text-fg-muted">{issueText.lines(issue)}</span>
                  {" · "}
                  {issueText.problem(issue)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
