"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { MANAGEMENT_FILTER_ALL as ALL } from "@/entities/instructor/learners/learnerManagement.constants";
import { formatDateTime } from "@/shared/lib/format";
import { PagedList } from "../../shared/lists/PagedList";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

const PAGE_SIZE = 20;

export function InstructorActivityPage() {
  const t = useTranslations("instructor.activity"),
    tRoot = useTranslations("instructor"),
    locale = useLocale(),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [action, setAction] = useState(ALL);
  if (!instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ACTIVITY_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const own = preview.model.activity;
  const rows = own.filter(
    (row) =>
      (action === ALL || row.action === action) &&
      `${row.actor} ${row.target} ${row.reason}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-fg-muted">{t("description")}</p>
      </header>
      <div className="grid gap-3 md:grid-cols-2">
        <TextInput label={t("search")} value={search} onChange={setSearch} />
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
      <PagedList key={`${action}:${search}`} items={rows} pageSize={PAGE_SIZE}>
        {(pageRows) => (
          <ol className="divide-y divide-border rounded-card border border-border bg-surface px-5">
            {pageRows.map((row) => (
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
        )}
      </PagedList>
      {!rows.length ? <EmptyState title={t("empty")} description={t("emptyNote")} /> : null}
    </div>
  );
}
