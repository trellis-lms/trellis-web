"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  LEARNER_STATES as S,
  LEARNER_ACTIONS as A,
} from "@/entities/instructor/learners/learnerManagement.constants";
import { canReadManagedLearner } from "@/entities/instructor/learners/learnerManagement.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { canReadSubmission, gradeTotal } from "@/entities/instructor/grading/grading.preview";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { LearnerAction } from "@/entities/instructor/learners/learnerManagement.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ActionDialog = dynamic(() =>
  import("./LearnerActionDialog").then((module) => module.LearnerActionDialog),
);
export function InstructorLearnerDetail({ learnerId }: { learnerId: string }) {
  const t = useTranslations("instructor.management"),
    tRoot = useTranslations("instructor"),
    locale = useLocale(),
    preview = useInstructorPreview();
  const [action, setAction] = useState<LearnerAction | null>(null);
  const row = preview.model.managedLearners.find(
    (item) => item.id === learnerId && canReadManagedLearner(preview.model, preview.persona, item),
  );
  if (!row)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const course = preview.model.courses.find((item) => item.course.slug === row.courseSlug),
    cohort = preview.model.teachingCohorts.find((item) => item.id === row.cohortId);
  const submissions = preview.model.gradingSubmissions.filter(
    (item) =>
      item.learnerUserId === row.learnerUserId &&
      item.courseSlug === row.courseSlug &&
      canReadSubmission(preview.model, preview.persona, item, preview.userId),
  );
  const actions =
    row.state === S.PENDING
      ? [A.APPROVE, A.REJECT]
      : row.state === S.ACTIVE
        ? [A.SUSPEND]
        : row.state === S.SUSPENDED
          ? [A.RESTORE]
          : row.state === S.INVITED
            ? [A.RESEND, A.CANCEL]
            : [];
  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5">
      <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioLearners} />
      <header className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-card border border-border bg-surface p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Avatar name={row.name} size="lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{row.name}</h1>
          <p className="mt-1 text-sm break-words text-fg-muted">{row.email}</p>
          <p className="mt-2 text-sm text-fg-brand">{t(`states.${row.state}`)}</p>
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
            {[
              [t("course"), course?.course.title],
              [t("group"), cohort?.name],
              [t("edition"), course?.versioning.history.find((item) => item.id === row.versionId)?.number],
              [t("joined"), row.joinedAt ? formatDateTime(row.joinedAt, locale) : t("notJoined")],
              [
                t("lastActive"),
                row.lastActiveAt ? formatDateTime(row.lastActiveAt, locale) : t("noActivity"),
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-fg-muted">{label}</dt>
                <dd className="mt-1 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5">
            <ProgressBar label={t("progress")} value={row.progress} />
          </div>
          <p className="mt-4 text-xs text-fg-muted">{t("freeCourse")}</p>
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
          <h2 className="mt-6 text-lg font-semibold">{t("latestReason")}</h2>
          <p className="mt-3 text-sm whitespace-pre-wrap">{row.reason}</p>
          <p className="mt-4 text-xs text-fg-muted">
            {t("invitationAttempts", { count: row.invitationAttempts })}
          </p>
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
