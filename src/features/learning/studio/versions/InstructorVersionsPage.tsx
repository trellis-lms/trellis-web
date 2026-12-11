"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { versionContent } from "@/entities/instructor/courses/courseVersion.preview";
import { OUTCOME_CATALOG } from "@/entities/instructor/courses/courseVersion.fixtures";
import { COURSE_VERSION_STATES } from "@/entities/instructor/courses/courseVersion.constants";
import type { VersionContent } from "@/entities/instructor/courses/courseVersion.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { CourseVersionControls } from "./CourseVersionControls";
export function InstructorVersionsPage({ courseSlug }: { courseSlug: string }) {
  const t = useTranslations("instructor");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const router = useRouter();
  const record = preview.model.courses.find(
    (item) => item.course.slug === courseSlug && preview.canRead(item),
  );
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  if (!record)
    return <EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />;
  const draft = record.versioning.draft;
  const entries = [
    ...record.versioning.history,
    ...(draft
      ? [
          {
            ...draft,
            state: COURSE_VERSION_STATES.DRAFT,
            author: t("versions.you"),
            at: record.row.updatedAt,
          },
        ]
      : []),
  ];
  const options = entries.map((item) => ({
    value: item.id,
    label: t("versions.entry", { number: item.number, state: t(`versions.states.${item.state}`) }),
  }));
  const left = entries.find((item) => item.id === leftId) ?? entries[0];
  const right = entries.find((item) => item.id === rightId) ?? entries.at(-1);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("versions.title")}</h1>
          <p className="mt-1 text-sm text-fg-muted">{record.course.title}</p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          href={STUDIO_ROUTES.studioCourse(courseSlug)}
          label={t("versions.back")}
        />
      </header>
      <section className="rounded-card border border-border bg-info-subtle p-4">
        <h2 className="font-semibold">{t("versions.protectedTitle")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("versions.protectedNote")}</p>
        <div className="mt-3">
          <CourseVersionControls record={record} />
        </div>
      </section>
      <ol className="grid gap-3 md:grid-cols-2">
        {entries.map((item) => (
          <li key={item.id} className="min-w-0 rounded-card border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{t("versions.number", { number: item.number })}</h2>
              <Badge
                variant={item.state === COURSE_VERSION_STATES.DRAFT ? "info" : "success"}
                label={t(`versions.states.${item.state}`)}
              />
            </div>
            <p className="mt-3 text-sm">{item.summary}</p>
            <p className="mt-2 text-xs text-fg-muted">
              {t("versions.by", { name: item.author, date: formatDateTime(item.at, locale) })}
            </p>
            <Button
              className="mt-3"
              size="sm"
              variant="secondary"
              label={t(item.state === COURSE_VERSION_STATES.DRAFT ? "versions.openDraft" : "versions.view")}
              onClick={() => {
                preview.selectVersion(record, item.id);
                router.push(STUDIO_ROUTES.studioCourse(courseSlug));
              }}
            />
          </li>
        ))}
      </ol>
      {left && right ? (
        <section className="min-w-0 rounded-card border border-border bg-surface p-4">
          <h2 className="text-lg font-semibold">{t("versions.compare")}</h2>
          <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2">
            <div className="min-w-0">
              <Selector
                label={t("versions.earlier")}
                value={left.id}
                options={options}
                onChange={setLeftId}
              />
              <VersionContents content={versionContent(record, left.id)} />
            </div>
            <div className="min-w-0">
              <Selector
                label={t("versions.later")}
                value={right.id}
                options={options}
                onChange={setRightId}
              />
              <VersionContents content={versionContent(record, right.id)} />
            </div>
          </div>
        </section>
      ) : null}
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="font-semibold">{t("versions.references")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("versions.referenceNote")}</p>
        <ul className="mt-3 space-y-2">
          {record.versioning.references.map((ref) => (
            <li key={ref.id} className="text-sm">
              {t(`versions.referenceKinds.${ref.kind}`)} · {ref.label} ·{" "}
              {t("versions.number", {
                number: record.versioning.history.find((item) => item.id === ref.versionId)?.number ?? 1,
              })}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
function VersionContents({ content }: { content: VersionContent | undefined }) {
  const t = useTranslations("instructor");
  if (!content) return null;
  return (
    <ul className="mt-4 space-y-3">
      {content.lessons.map((lesson) => (
        <li key={lesson.id} className="rounded-control border border-border p-3">
          <h3 className="text-sm font-semibold break-words">{lesson.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-fg-muted">{lesson.description}</p>
          <p className="mt-2 text-xs">{t("versions.minutes", { count: lesson.durationMinutes })}</p>
          <h4 className="mt-3 text-xs font-semibold">{t("rules.prerequisites")}</h4>
          <ul className="mt-1 text-xs text-fg-muted">
            {content.rules[lesson.id]?.prerequisites.length ? (
              content.rules[lesson.id]?.prerequisites.map((rule) => (
                <li key={rule.targetId}>
                  {content.lessons.find((item) => item.id === rule.targetId)?.title ??
                    content.assessments.find((item) => item.id === rule.targetId)?.title ??
                    t("rules.unavailable")}{" "}
                  · {t(`rules.kinds.${rule.kind}`)} {rule.score}
                </li>
              ))
            ) : (
              <li>{t("rules.noPrerequisites")}</li>
            )}
          </ul>
          <h4 className="mt-3 text-xs font-semibold">{t("rules.outcomes")}</h4>
          <ul className="mt-1 text-xs text-fg-muted">
            {content.rules[lesson.id]?.outcomeIds.map((id) => {
              const outcome = OUTCOME_CATALOG.find((item) => item.id === id);
              return (
                <li key={id}>
                  {outcome
                    ? `${outcome.level} · ${outcome.label} · ${outcome.taxonomyVersion}`
                    : t("rules.unavailable")}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
