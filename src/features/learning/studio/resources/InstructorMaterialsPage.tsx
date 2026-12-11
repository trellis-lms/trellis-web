"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  MATERIAL_ACTIONS as A,
  MATERIAL_STATES as S,
  MATERIAL_SAMPLE_IDS,
  MATERIAL_FILTER_ALL,
} from "@/entities/instructor/materials/material.constants";
import { canReadDocument, documentEligible } from "@/entities/instructor/materials/material.selectors";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { MaterialCommand } from "@/entities/instructor/materials/material.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ActionDialog = dynamic(() =>
  import("./MaterialActionDialog").then((module) => module.MaterialActionDialog),
);
export function InstructorMaterialsPage({ assetId }: { assetId?: string }) {
  const t = useTranslations("instructor.materials"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview(),
    locale = useLocale();
  const [search, setSearch] = useState(""),
    [state, setState] = useState<string>(MATERIAL_FILTER_ALL),
    [action, setAction] = useState<MaterialCommand | null>(null);
  const own = preview.model.learningDocuments.filter((item) =>
    canReadDocument(preview.model, preview.persona, item),
  );
  const doc = own.find((item) => item.id === assetId);
  const course = preview.model.courses.find((item) => item.course.slug === doc?.courseSlug);
  const writable = instructorCan(preview.persona, C.DOCUMENT_WRITE),
    reviewer = instructorCan(preview.persona, C.DOCUMENT_REVIEW);
  function command(kind: MaterialCommand["kind"]) {
    const first = course ?? preview.model.courses.find(preview.canRead);
    if (!first) return;
    setAction({
      kind,
      target: doc?.id ?? "",
      courseSlug: first.course.slug,
      lessonId: doc?.lessonId ?? first.lessons[0]?.id ?? "",
      versionId: "",
      sampleId: MATERIAL_SAMPLE_IDS.CLEAN,
      expectedRevision: doc?.revision ?? 0,
      reason: "",
      confirmed: false,
    });
  }
  if (!instructorCan(preview.persona, C.DOCUMENT_READ) || (assetId && !doc))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  if (!doc)
    return (
      <div className="flex min-w-0 flex-col gap-5">
        <header className="flex flex-wrap justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
            <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
          </div>
          {writable ? (
            <Button
              size="sm"
              variant="primary"
              label={t("actions.uploadDocument")}
              onClick={() => command(A.UPLOAD)}
            />
          ) : null}
        </header>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label={t("search")} value={search} onChange={setSearch} />
          <Selector
            label={t("reviewState")}
            value={state}
            onChange={setState}
            options={[
              { value: MATERIAL_FILTER_ALL, label: t("all") },
              ...Object.values(S).map((value) => ({ value, label: t(`states.${value}`) })),
            ]}
          />
        </div>
        <ul className="divide-y divide-border rounded-card border border-border bg-surface px-5">
          {own
            .filter(
              (item) =>
                (state === MATERIAL_FILTER_ALL || state === item.state) &&
                item.fileName.toLowerCase().includes(search.toLowerCase()),
            )
            .map((item) => (
              <li key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0 flex-1 basis-48">
                  <h2 className="text-base font-semibold break-words">{item.fileName}</h2>
                  <p className="mt-2 text-xs text-fg-muted">
                    {
                      preview.model.courses.find((course) => course.course.slug === item.courseSlug)?.course
                        .title
                    }
                  </p>
                  <p className="mt-2 text-sm text-fg-brand">
                    {t(`states.${item.state}`)} · {t(`scans.${item.scan}`)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("open")}
                  href={STUDIO_ROUTES.studioResource(item.id)}
                />
              </li>
            ))}
        </ul>
        {!own.length ? <EmptyState title={t("empty")} description={t("emptyNote")} /> : null}
        <p className="text-xs text-fg-muted">{t("metadataOnly")}</p>
        {action ? <ActionDialog command={action} onClose={() => setAction(null)} /> : null}
      </div>
    );
  const eligible = documentEligible(doc);
  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-5">
      <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioResources} />
      <header>
        <h1 className="text-2xl font-semibold break-words">{doc.fileName}</h1>
        <p className="mt-2 text-sm text-fg-muted">{course?.course.title}</p>
      </header>
      <section className="rounded-card border border-border bg-surface p-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className="text-lg font-semibold">{t("reviewState")}</h2>
            <p className="mt-2 font-medium text-fg-brand">{t(`states.${doc.state}`)}</p>
            <p className="mt-3 text-sm">{t(`scans.${doc.scan}`)}</p>
            <p className="mt-2 text-sm">{t(`licenses.${doc.license}`)}</p>
            <p className="mt-3 text-xs text-fg-muted">{t(eligible ? "eligible" : "blocked")}</p>
          </div>
          <div>
            <h2 className="text-lg font-semibold">{t("useStatus")}</h2>
            <p className="mt-2 text-sm">
              {t(doc.published && doc.state === S.APPROVED ? "published" : "notPublished")}
            </p>
            <p className="mt-3 text-xs text-fg-muted">{t("approvalSeparate")}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {reviewer && doc.state === S.PENDING ? (
            <>
              <Button
                size="sm"
                variant="primary"
                label={t("actions.approveDocument")}
                onClick={() => command(A.APPROVE)}
                isDisabled={!eligible}
              />
              <Button
                size="sm"
                variant="secondary"
                label={t("actions.rejectDocument")}
                onClick={() => command(A.REJECT)}
              />
            </>
          ) : null}
          {writable && doc.state === S.REJECTED ? (
            <Button
              size="sm"
              variant="secondary"
              label={t("actions.resubmitDocument")}
              onClick={() => command(A.RESUBMIT)}
            />
          ) : null}
          {writable && doc.state === S.APPROVED ? (
            <Button
              size="sm"
              variant="secondary"
              label={t("actions.attachDocument")}
              onClick={() => command(A.ATTACH)}
              isDisabled={!eligible || !course?.versioning.draft}
            />
          ) : null}
        </div>
      </section>
      <details className="rounded-card border border-border bg-surface p-5">
        <summary className="cursor-pointer text-sm font-semibold">{t("fileDetails")}</summary>
        <dl className="mt-4 space-y-3 text-sm">
          {[
            [t("format"), doc.mime],
            [t("size"), t("bytes", { size: formatNumber(doc.sizeBytes, locale) })],
            [t("provenance"), doc.provenance],
            [t("version"), formatNumber(doc.version, locale)],
            [t("checksum"), doc.checksum],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-fg-muted">{label}</dt>
              <dd className="mt-1 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
      <section className="rounded-card border border-border bg-surface p-5">
        <h2 className="text-lg font-semibold">{t("history")}</h2>
        <ol className="mt-3 divide-y divide-border">
          {doc.history.map((entry, index) => (
            <li key={index} className="py-3 text-sm">
              <p className="font-medium">
                {entry.actor} · {formatDateTime(entry.at, locale)}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-fg-muted">{entry.reason}</p>
            </li>
          ))}
        </ol>
        {!doc.history.length ? <p className="mt-3 text-sm text-fg-muted">{t("noHistory")}</p> : null}
      </section>
      <p className="text-xs text-fg-muted">{t("metadataOnly")}</p>
      {action ? <ActionDialog command={action} onClose={() => setAction(null)} /> : null}
    </div>
  );
}
