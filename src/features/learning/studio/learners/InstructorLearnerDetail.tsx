"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  LEARNER_STATES as S,
  LEARNER_ACTIONS as A,
} from "@/entities/instructor/learners/learnerManagement.constants";
import { findClassStudent } from "@/entities/instructor/learners/learnerManagement.selectors";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { canReadSubmission, gradeTotal } from "@/entities/instructor/grading/grading.preview";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { LearnerAction } from "@/entities/instructor/learners/learnerManagement.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ActionDialog = dynamic(() =>
  import("./LearnerActionDialog").then((module) => module.LearnerActionDialog),
);
export function InstructorLearnerDetail({ learnerId }: { learnerId: string }) {
  const t = useTranslations("instructor.management"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [action, setAction] = useState<LearnerAction | null>(null);
  const row = findClassStudent(preview.model, preview.persona, learnerId);
  if (!row)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const submissions = preview.model.gradingSubmissions.filter(
    (item) =>
      item.learnerUserId === row.id &&
      canReadSubmission(preview.model, preview.persona, item, preview.userId),
  );
  const actions = row.state === S.ACTIVE ? [A.SUSPEND] : [A.RESTORE];
  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5">
      <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioLearners} />
      <header className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-card border border-border bg-surface p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Avatar name={row.name} size="lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{row.name}</h1>
          <p className="mt-1 text-sm break-words text-fg-muted">{row.email}</p>
          <Badge
            className="mt-2"
            variant={row.state === S.ACTIVE ? "success" : "warning"}
            label={t(`states.${row.state}`)}
          />
        </div>
        <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
          {instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.LEARNER_MANAGE)
            ? actions.map((kind) => (
                <Button
                  key={kind}
                  size="sm"
                  variant="secondary"
                  label={t(`actions.${kind}`)}
                  onClick={() => setAction(kind)}
                />
              ))
            : null}
        </div>
      </header>
      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">{t("learning")}</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div>
              <dt className="text-xs text-fg-muted">{t("group")}</dt>
              <dd className="mt-1 font-medium">{row.classes.map((item) => item.name).join(", ")}</dd>
            </div>
          </dl>
          <div className="mt-5">
            <ProgressBar label={t("progress")} value={row.progress} />
          </div>
        </section>
        <section className="rounded-card border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">{t("results")}</h2>
          <ul className="mt-4 divide-y divide-border">
            {submissions.map((item) => {
              const grade = item.grades.at(-1);
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="text-sm">
                    {grade
                      ? t("recordedScore", {
                          score: gradeTotal(grade),
                        })
                      : t("ungraded")}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("reviewWork")}
                    href={STUDIO_ROUTES.studioSubmission(item.id)}
                  />
                </li>
              );
            })}
          </ul>
          {!submissions.length ? <p className="mt-3 text-sm text-fg-muted">{t("noResults")}</p> : null}
          {row.reason ? (
            <>
              <h2 className="mt-6 text-lg font-semibold">{t("latestReason")}</h2>
              <p className="mt-3 text-sm whitespace-pre-wrap">{row.reason}</p>
            </>
          ) : null}
          <Button
            className="mt-4"
            variant="ghost"
            size="sm"
            label={t("activity")}
            href={STUDIO_ROUTES.studioActivity}
          />
        </section>
      </div>
      {action ? <ActionDialog kind={action} row={row} onClose={() => setAction(null)} /> : null}
    </div>
  );
}
