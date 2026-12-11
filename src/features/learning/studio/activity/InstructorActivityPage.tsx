"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { MANAGEMENT_FILTER_ALL as ALL } from "@/entities/instructor/learners/learnerManagement.constants";
import { formatDateTime } from "@/shared/lib/format";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function InstructorActivityPage() {
  const t = useTranslations("instructor.activity"),
    tRoot = useTranslations("instructor"),
    locale = useLocale(),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [course, setCourse] = useState(ALL),
    [action, setAction] = useState(ALL),
    [limit, setLimit] = useState(20);
  if (!instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ACTIVITY_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const courses = preview.model.courses.filter(preview.canRead),
    own = preview.model.activity.filter((row) => courses.some((item) => item.course.slug === row.courseSlug));
  const rows = own.filter(
    (row) =>
      (course === ALL || row.courseSlug === course) &&
      (action === ALL || row.action === action) &&
      `${row.actor} ${row.target} ${row.reason}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-fg-muted">{t("description")}</p>
      </header>
      <div className="grid gap-3 md:grid-cols-3">
        <TextInput label={t("search")} value={search} onChange={setSearch} />
        <Selector
          label={t("course")}
          value={course}
          onChange={setCourse}
          options={[
            { value: ALL, label: t("all") },
            ...courses.map((item) => ({ value: item.course.slug, label: item.course.title })),
          ]}
        />
        <Selector
          label={t("action")}
          value={action}
          onChange={setAction}
          options={[
            { value: ALL, label: t("all") },
            ...Array.from(new Set(own.map((row) => row.action))).map((value) => ({
              value,
              label: t(`actions.${value}`),
            })),
          ]}
        />
      </div>
      <p className="rounded-control bg-info-subtle p-3 text-xs text-fg-muted">{t("privacy")}</p>
      <ol className="divide-y divide-border rounded-card border border-border bg-surface px-5">
        {rows.slice(0, limit).map((row) => (
          <li key={row.id} className="grid min-w-0 gap-3 py-4 md:grid-cols-[10rem_1fr]">
            <p className="text-xs text-fg-muted">{formatDateTime(row.at, locale)}</p>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{t(`actions.${row.action}`)}</p>
              <p className="mt-1 text-sm break-words">{row.target}</p>
              <p className="mt-1 text-xs text-fg-muted">
                {row.actor} · {t(`outcomes.${row.outcome}`)}
              </p>
              {row.reason ? (
                <p className="mt-2 text-sm whitespace-pre-wrap text-fg-muted">{row.reason}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      {!rows.length ? <EmptyState title={t("empty")} description={t("emptyNote")} /> : null}
      {rows.length > limit ? (
        <Button variant="secondary" label={t("more")} onClick={() => setLimit(limit + 20)} />
      ) : null}
    </div>
  );
}
