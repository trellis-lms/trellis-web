"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Popover } from "@astryxdesign/core/Popover";
import type { ExamDraft, ExamIssue } from "@/entities/learning/examText/examText.types";
import { TriangleAlert } from "@/ui/icons/lucide";
import { EXAM_PRESENTATION } from "./examBuilder.constants";

const LIST_WIDTH = 440;

/** How a problem is worded, the same wherever it shows. */
export function useExamIssueText() {
  const t = useTranslations("examBuilder");
  return {
    lines: ({ line, endLine }: ExamIssue) =>
      endLine > line
        ? t("issues.range", { start: line + 1, end: endLine + 1 })
        : t("issues.at", { line: line + 1 }),
    problem: ({ code }: ExamIssue) => t(`issues.${code}`),
    fix: ({ code }: ExamIssue) => t(`issueFixes.${code}`),
  };
}

/** How many problems the text has, opening the list of them; a bottom sheet on a phone. */
export function ExamIssuesButton({
  draft,
  isSaveBlocked,
  onReveal,
}: {
  draft: ExamDraft;
  /** Whether the page refuses to save until the list is empty. */
  isSaveBlocked: boolean;
  onReveal: (line: number) => void;
}) {
  const t = useTranslations("examBuilder");
  const issueText = useExamIssueText();
  const [isOpen, setOpen] = useState(false);
  // The chosen line waits until the closing list has handed focus back to its button (a phone's sheet
  // does so only once it has slid away), then takes focus from it.
  const chosen = useRef<number | null>(null);
  const takeFocus = () => {
    const line = chosen.current;
    if (line === null) return;
    chosen.current = null;
    requestAnimationFrame(() => onReveal(line));
  };
  const numbers = new Map(draft.questions.map((question) => [question.key, question.number]));
  const note = !draft.questions.length
    ? "issueList.noQuestions"
    : isSaveBlocked
      ? "issueList.blocked"
      : "issueList.skipped";

  return (
    <span onFocus={takeFocus}>
      <Popover
        isOpen={isOpen}
        onOpenChange={setOpen}
        presentation="adaptive"
        placement={EXAM_PRESENTATION.POPOVER_PLACEMENT}
        alignment={EXAM_PRESENTATION.MENU_ALIGNMENT}
        width={LIST_WIDTH}
        label={t("issueList.title")}
        content={
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-fg">{t("issueList.title")}</span>
            <span className="text-sm text-fg-muted">{t(note)}</span>
            <ul className="flex flex-col divide-y divide-border">
              {draft.issues.map((issue) => {
                const number = issue.questionKey === null ? undefined : numbers.get(issue.questionKey);
                return (
                  <li key={`${issue.code}-${issue.line}`}>
                    <button
                      type="button"
                      className="flex w-full flex-col gap-0.5 rounded-control px-2 py-2 text-left text-sm hover:bg-surface-hover"
                      onClick={() => {
                        chosen.current = issue.line;
                        setOpen(false);
                      }}
                    >
                      <span className="font-medium text-fg-muted tabular-nums">
                        {issueText.lines(issue)}
                        {number === undefined ? null : ` · ${t("question.number", { number })}`}
                      </span>
                      <span className="text-fg">{issueText.problem(issue)}</span>
                      <span className="break-words text-fg-muted">{issueText.fix(issue)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        }
      >
        <Button
          size="sm"
          variant="secondary"
          label={t("issueCount", { count: draft.issues.length })}
          icon={<Icon icon={TriangleAlert} size="sm" className="text-warning" />}
        />
      </Popover>
    </span>
  );
}
