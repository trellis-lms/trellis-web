"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  INTEGRATION_ACTIONS,
  IMPORT_SAMPLES,
} from "@/entities/instructor/integrations/integration.constants";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ACTION_DELAY,
} from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { validateQuestionPayload } from "@/entities/instructor/questions/questionAuthoring.validation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { IntegrationCommand } from "@/entities/instructor/integrations/integration.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function QuestionImportPage() {
  const t = useTranslations("instructor.integrations"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const courses = preview.model.courses.filter(preview.canRead);
  const [courseSlug, setCourse] = useState(courses[0]?.course.slug ?? ""),
    [sample, setSample] = useState<IntegrationCommand["sample"]>(IMPORT_SAMPLES.VALID),
    [reason, setReason] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null),
    [done, setDone] = useState(false);
  const busy = useRef(false);
  const course = courses.find((item) => item.course.slug === courseSlug);
  const rows = preview.model.questionBank
    .filter(
      (item) =>
        item.courseSlug === courseSlug &&
        item.revisions.some((revision) => validateQuestionPayload(revision.payload) === null),
    )
    .slice(0, 2);
  if (!instructorCan(preview.persona, C.QUESTION_WRITE) || !instructorCan(preview.persona, C.ANSWER_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  async function submit() {
    if (busy.current || !course || !confirmed) return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyIntegration(
      {
        kind: INTEGRATION_ACTIONS.IMPORT,
        courseSlug,
        lessonId: "",
        toolId: "",
        sample,
        expectedRevision: course.revision,
        confirmed,
        reason,
      },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (result.ok) {
      setDone(true);
      setError(null);
    } else setError(result.error);
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioQuestionBank} />
      <h1 className="text-2xl font-semibold">{t("importTitle")}</h1>
      <p className="rounded-control bg-info-subtle p-4 text-sm">{t("importNote")}</p>
      <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5">
        <Selector
          label={t("course")}
          value={courseSlug}
          onChange={(value) => {
            setCourse(value);
            setDone(false);
            setConfirmed(false);
          }}
          options={courses.map((item) => ({ value: item.course.slug, label: item.course.title }))}
        />
        <Selector
          label={t("package")}
          value={sample}
          onChange={(value) => {
            const next = Object.values(IMPORT_SAMPLES).find((item) => item === value);
            if (next) {
              setSample(next);
              setDone(false);
              setConfirmed(false);
            }
          }}
          options={Object.values(IMPORT_SAMPLES).map((value) => ({ value, label: t(`samples.${value}`) }))}
        />
        <h2 className="text-lg font-semibold">{t("mapping")}</h2>
        <p className="text-xs text-fg-muted">{t("atomic")}</p>
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id} className="py-3 text-sm">
              <p>{row.revisions.at(-1)?.payload.prompt}</p>
              <p className="mt-1 text-xs text-fg-muted">
                {t(sample === IMPORT_SAMPLES.VALID ? "rowReady" : "rowBlocked")}
              </p>
            </li>
          ))}
        </ul>
        {!rows.length ? <p className="text-sm text-fg-muted">{t("noRows")}</p> : null}
        <TextArea label={t("reason")} value={reason} onChange={setReason} rows={2} />
        <CheckboxInput size="sm" label={t("confirmImport")} value={confirmed} onChange={setConfirmed} />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        {done ? (
          <p role="status" className="text-sm text-success">
            {t("imported")}
          </p>
        ) : null}
        <Button
          variant="primary"
          label={t("importAction")}
          onClick={submit}
          isLoading={pending}
          isDisabled={
            !confirmed ||
            !reason.trim() ||
            sample !== IMPORT_SAMPLES.VALID ||
            !rows.length ||
            !course?.versioning.draft
          }
        />
        {done ? (
          <Button variant="secondary" label={t("back")} href={STUDIO_ROUTES.studioQuestionBank} />
        ) : null}
      </section>
    </div>
  );
}
