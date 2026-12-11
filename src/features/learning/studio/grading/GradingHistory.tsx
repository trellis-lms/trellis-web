"use client";
import { useLocale, useTranslations } from "next-intl";
import type { GradingSubmission } from "@/entities/instructor/grading/grading.types";
import { gradeTotal } from "@/entities/instructor/grading/grading.preview";
import { formatDateTime } from "@/shared/lib/format";
export function GradingHistory({
  submission,
  showNotes,
}: {
  submission: GradingSubmission;
  showNotes: boolean;
}) {
  const t = useTranslations("instructor.grading");
  const locale = useLocale();
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold">{t("history")}</h2>
      <p className="mt-2 text-xs leading-relaxed text-fg-muted">{t("historyNote")}</p>
      {submission.grades.length ? (
        <ol className="mt-4 space-y-4">
          {submission.grades.map((entry, index) => {
            const previous = submission.grades[index - 1];
            return (
              <li key={entry.id} className="border-l-2 border-border pl-4">
                <h3 className="text-sm font-semibold">{t(previous ? "adjustment" : "initialGrade")}</h3>
                <p className="mt-1 text-sm font-medium">
                  {previous
                    ? t("scoreChange", { old: gradeTotal(previous), next: gradeTotal(entry) })
                    : t("recordedScore", { score: gradeTotal(entry) })}
                </p>
                <p className="mt-1 text-xs text-fg-muted">
                  {t("historyBy", { name: entry.actor, date: formatDateTime(entry.at, locale) })}
                </p>
                {showNotes ? (
                  <>
                    <p className="mt-2 text-sm whitespace-pre-wrap">{entry.reason}</p>
                    {entry.feedback ? (
                      <p className="mt-2 text-sm whitespace-pre-wrap text-fg-muted">{entry.feedback}</p>
                    ) : null}
                  </>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-fg-muted">{t("ungraded")}</p>
      )}
    </section>
  );
}
