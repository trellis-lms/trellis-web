"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  LEARNER_STATES as S,
  LEARNER_ACTIONS as A,
  MANAGEMENT_FILTER_ALL as ALL,
} from "@/entities/instructor/learners/learnerManagement.constants";
import { canReadManagedLearner } from "@/entities/instructor/learners/learnerManagement.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { LearnerAction, ManagedLearner } from "@/entities/instructor/learners/learnerManagement.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ActionDialog = dynamic(() =>
  import("./LearnerActionDialog").then((module) => module.LearnerActionDialog),
);
export function InstructorLearnersPage() {
  const t = useTranslations("instructor.management"),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState<string>(ALL),
    [course, setCourse] = useState(ALL);
  const [action, setAction] = useState<{ kind: LearnerAction; row?: ManagedLearner } | null>(null);
  const own = preview.model.managedLearners.filter((row) =>
    canReadManagedLearner(preview.model, preview.persona, row),
  );
  const rows = own.filter(
    (row) =>
      (filter === ALL || row.state === filter) &&
      (course === ALL || row.courseSlug === course) &&
      `${row.name} ${row.email}`.toLowerCase().includes(search.toLowerCase()),
  );
  const writable = instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.LEARNER_MANAGE);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-sm text-fg-muted">{t("description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" label={t("activity")} href={STUDIO_ROUTES.studioActivity} />
          {writable ? (
            <Button
              size="sm"
              variant="primary"
              label={t("actions.inviteLearner")}
              onClick={() => setAction({ kind: A.INVITE })}
            />
          ) : null}
        </div>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {[S.ACTIVE, S.PENDING, S.INVITED].map((state) => (
          <div key={state} className="rounded-control border border-border bg-surface p-4">
            <p className="text-xs text-fg-muted">{t(`states.${state}`)}</p>
            <p className="mt-2 text-2xl font-semibold">{own.filter((row) => row.state === state).length}</p>
          </div>
        ))}
      </div>
      <section className="rounded-card border border-border bg-surface p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <TextInput label={t("search")} value={search} onChange={setSearch} />
          <Selector
            label={t("state")}
            value={filter}
            options={[
              { value: ALL, label: t("all") },
              ...Object.values(S).map((value) => ({ value, label: t(`states.${value}`) })),
            ]}
            onChange={setFilter}
          />
          <Selector
            label={t("course")}
            value={course}
            options={[
              { value: ALL, label: t("all") },
              ...preview.model.courses
                .filter(preview.canRead)
                .map((item) => ({ value: item.course.slug, label: item.course.title })),
            ]}
            onChange={setCourse}
          />
        </div>
        <ul className="mt-5 divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id} className="flex min-w-0 flex-wrap items-center gap-3 py-4">
              <Avatar name={row.name} size="md" />
              <div className="min-w-0 flex-1 basis-40">
                <h2 className="font-semibold">{row.name}</h2>
                <p className="mt-1 truncate text-xs text-fg-muted">{row.email}</p>
                <p className="mt-1 text-xs text-fg-muted">
                  {preview.model.courses.find((item) => item.course.slug === row.courseSlug)?.course.title}
                </p>
              </div>
              <div className="min-w-0 basis-36">
                <p className="mb-2 text-xs font-medium text-fg-brand">{t(`states.${row.state}`)}</p>
                <ProgressBar label={t("progress")} value={row.progress} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("profile")}
                  href={STUDIO_ROUTES.studioLearner(row.id)}
                />
                {writable && row.state === S.PENDING ? (
                  <>
                    <Button
                      size="sm"
                      variant="primary"
                      label={t("actions.approveLearner")}
                      onClick={() => setAction({ kind: A.APPROVE, row })}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      label={t("actions.rejectLearner")}
                      onClick={() => setAction({ kind: A.REJECT, row })}
                    />
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {!rows.length ? <EmptyState title={t("empty")} description={t("emptyNote")} /> : null}
      </section>
      {action ? <ActionDialog {...action} onClose={() => setAction(null)} /> : null}
    </div>
  );
}
