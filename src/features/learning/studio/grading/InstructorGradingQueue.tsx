"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Avatar } from "@astryxdesign/core/Avatar";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { GRADING_FILTERS } from "@/entities/instructor/grading/grading.constants";
import {
  canReadSubmission,
  activeSubmissionDelegation,
  gradingContext,
  gradeTotal,
} from "@/entities/instructor/grading/grading.preview";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function InstructorGradingQueue() {
  const t = useTranslations("instructor.grading");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const [search, setSearch] = useState("");
  const [state, setState] = useState<string>(GRADING_FILTERS.ALL);
  const own = preview.model.gradingSubmissions.filter((item) =>
    canReadSubmission(preview.model, preview.persona, item),
  );
  const rows = own.filter((item) => {
    const context = gradingContext(preview.model, item);
    return (
      (state === GRADING_FILTERS.ALL ||
        (state === GRADING_FILTERS.WAITING && !item.grades.length) ||
        (state === GRADING_FILTERS.GRADED && item.grades.length > 0) ||
        (state === GRADING_FILTERS.DELEGATED &&
          Boolean(activeSubmissionDelegation(preview.model, preview.persona, item)))) &&
      `${item.studentName} ${context?.assessment.title} ${context?.course.course.title}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  });
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <Button
          className="mt-3"
          size="sm"
          variant="secondary"
          label={t("fullAttempts")}
          href={STUDIO_ROUTES.studioAttemptReviews}
        />
        <p className="mt-2 max-w-2xl text-sm text-fg-muted">{t("description")}</p>
      </header>
      <div className="grid gap-3 rounded-card border border-border bg-surface p-4 sm:grid-cols-2">
        <TextInput label={t("search")} value={search} onChange={setSearch} />
        <Selector
          label={t("filter")}
          value={state}
          options={Object.values(GRADING_FILTERS).map((value) => ({ value, label: t(`filters.${value}`) }))}
          onChange={setState}
        />
      </div>
      <p role="status" className="text-xs text-fg-muted">
        {t("queueSummary", { count: rows.length, waiting: own.filter((item) => !item.grades.length).length })}
      </p>
      {rows.length ? (
        <ul className="grid min-w-0 gap-3 xl:grid-cols-2">
          {rows.map((submission) => {
            const context = gradingContext(preview.model, submission);
            const current = submission.grades.at(-1);
            const delegated = activeSubmissionDelegation(preview.model, preview.persona, submission);
            return (
              <li key={submission.id} className="min-w-0 rounded-card border border-border bg-surface p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={submission.studentName} size="md" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold">{submission.studentName}</h2>
                    <p className="mt-1 text-xs text-fg-muted">{context?.cohort.name}</p>
                  </div>
                  <Badge
                    variant={current ? "success" : "warning"}
                    label={t(current ? "graded" : "waiting")}
                  />
                </div>
                <p className="mt-4 text-sm font-medium">{context?.assessment.title}</p>
                <p className="mt-1 text-xs text-fg-muted">{context?.course.course.title}</p>
                <p className="mt-3 text-xs text-fg-muted">
                  {t("submitted", { date: formatDateTime(submission.submittedAt, locale) })}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {current
                      ? t("score", { score: gradeTotal(current), max: context?.revision.payload.points ?? 0 })
                      : t("ungraded")}
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("open")}
                    href={STUDIO_ROUTES.studioSubmission(submission.id)}
                  />
                </div>
                {delegated ? (
                  <p className="mt-3 text-xs text-fg-brand">
                    {t("delegatedUntil", { date: formatDateTime(delegated.until, locale) })}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title={t(own.length ? "noMatches" : "empty")}
          description={t(own.length ? "noMatchesNote" : "emptyNote")}
        />
      )}
    </div>
  );
}
