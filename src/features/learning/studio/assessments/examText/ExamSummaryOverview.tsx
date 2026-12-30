"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamBankIssue, ExamDraft } from "@/entities/learning/examText/examText.types";
import { useExamIssueText } from "@/features/learning/shared/examText/ExamIssues";
import { CircleCheck, TriangleAlert } from "@/ui/icons/lucide";

/** What is about to be saved: counts, the questions to look at again and those that cannot be stored. */
export function ExamSummaryOverview({
  draft,
  blocked,
  onReveal,
  extraCount = 0,
  extraPoints = 0,
}: {
  draft: ExamDraft;
  blocked: readonly ExamBankIssue[];
  onReveal: (line: number) => void;
  /** Questions saved with the exam but not written in its text. */
  extraCount?: number;
  extraPoints?: number;
}) {
  const t = useTranslations("examBuilder");
  const format = useFormatter();
  const issueText = useExamIssueText();
  // A question the parser already flagged is listed with its line, so it is not repeated below.
  const flagged = new Set(draft.issues.map((issue) => issue.questionKey));
  const unstorable = blocked.filter((issue) => !flagged.has(issue.questionKey));
  const stats = [
    { label: t("summary.parts"), value: draft.sections.length },
    { label: t("summary.questions"), value: draft.questions.length + extraCount },
    { label: t("summary.points"), value: format.number(draft.totalPoints + extraPoints) },
    { label: t("summary.issues"), value: draft.issues.length },
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-control bg-surface-sunken px-3 py-2.5">
            <dt className="text-xs text-fg-muted">{stat.label}</dt>
            <dd className="mt-0.5 text-xl font-semibold text-fg tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-fg">{t("summary.byType")}</span>
        <ul className="flex flex-col divide-y divide-border rounded-control border border-border">
          {Object.values(Q).map((type) => (
            <li key={type} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="text-fg">{t(`types.${type}`)}</span>
              <span className="text-fg-muted tabular-nums">
                {draft.questions.filter((question) => question.type === type).length}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {draft.issues.length ? (
        <div className="flex flex-col gap-2 rounded-control bg-warning-subtle p-3">
          <span className="flex items-start gap-2 text-sm text-fg">
            <Icon icon={TriangleAlert} size="sm" className="mt-0.5 shrink-0 text-warning" />
            {t("summary.issuesWarning", { count: draft.issues.length })}
          </span>
          <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto pl-6">
            {draft.issues.map((issue) => (
              <li key={`${issue.code}-${issue.line}-${issue.questionKey}`}>
                <button
                  type="button"
                  className="text-left text-sm text-fg underline-offset-2 hover:underline"
                  onClick={() => onReveal(issue.line)}
                >
                  {issueText.lines(issue)}: {issueText.problem(issue)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : !unstorable.length ? (
        <span className="flex items-start gap-2 rounded-control bg-success-subtle p-3 text-sm text-fg">
          <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0 text-success" />
          {t("summary.readyNote")}
        </span>
      ) : null}
      {unstorable.length ? (
        <div className="flex flex-col gap-2 rounded-control bg-warning-subtle p-3">
          <span className="text-sm font-medium text-fg">{t("summary.blocked.title")}</span>
          <ul className="flex flex-col gap-1 text-sm text-fg-muted">
            {unstorable.map((issue) => (
              <li key={issue.questionKey}>
                {t("question.number", { number: issue.number })}: {t(`summary.blocked.${issue.code}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
