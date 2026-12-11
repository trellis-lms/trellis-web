"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import {
  APPROVED_TOOLS,
  INTEGRATION_ACTIONS,
  IMPORT_SAMPLES,
} from "@/entities/instructor/integrations/integration.constants";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ACTION_DELAY,
} from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function LessonToolPanel({
  courseSlug,
  lessonId,
  versionId,
}: {
  courseSlug: string;
  lessonId: string;
  versionId: string;
}) {
  const t = useTranslations("instructor.integrations"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const course = preview.model.courses.find(
    (item) => item.course.slug === courseSlug && preview.canRead(item),
  );
  const tools = APPROVED_TOOLS.filter((item) => item.scope === course?.scope);
  const link = preview.model.toolLinks.find(
    (item) => item.courseSlug === courseSlug && item.lessonId === lessonId && item.draftId === versionId,
  );
  const [toolId, setTool] = useState<string>(link?.toolId ?? tools[0]?.id ?? ""),
    [reason, setReason] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null),
    [saved, setSaved] = useState(false),
    [untrusted, setUntrusted] = useState(false);
  const busy = useRef(false);
  if (!course) return null;
  const writable =
    course.versioning.draft?.id === versionId && instructorCan(preview.persona, C.CONTENT_WRITE);
  async function save() {
    if (busy.current || !confirmed) return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyIntegration(
      {
        kind: INTEGRATION_ACTIONS.TOOL,
        courseSlug,
        lessonId,
        toolId,
        sample: IMPORT_SAMPLES.VALID,
        expectedRevision: course?.revision ?? 0,
        reason,
        confirmed,
      },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (result.ok) {
      setSaved(true);
      setError(null);
    } else setError(result.error);
  }
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold">{t("toolTitle")}</h2>
      <p className="text-sm text-fg-muted">{t("toolNote")}</p>
      {tools.length ? (
        <>
          <Selector
            label={t("tool")}
            value={toolId}
            onChange={(value) => {
              setTool(value);
              setSaved(false);
            }}
            isDisabled={!writable}
            options={tools.map((item) => ({ value: item.id, label: item.name }))}
          />
          {writable ? (
            <>
              <TextInput label={t("reason")} value={reason} onChange={setReason} />
              <CheckboxInput size="sm" label={t("confirmTool")} value={confirmed} onChange={setConfirmed} />
              <Button
                size="sm"
                variant="secondary"
                label={t("linkTool")}
                onClick={save}
                isLoading={pending}
                isDisabled={!confirmed || !reason.trim()}
              />
            </>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {tRoot(`errors.${error}`)}
            </p>
          ) : null}
          {saved || link ? (
            <p role="status" className="text-sm text-success">
              {t("toolSaved")}
            </p>
          ) : null}
          <details>
            <summary className="cursor-pointer text-sm">{t("trustCheck")}</summary>
            <Button
              className="mt-3"
              size="sm"
              variant="ghost"
              label={t("tryUntrusted")}
              onClick={() => setUntrusted(true)}
            />
            {untrusted ? (
              <p role="status" className="mt-3 text-sm text-danger">
                {t("untrustedDenied")}
              </p>
            ) : null}
          </details>
        </>
      ) : (
        <p className="text-sm text-fg-muted">{t("noTools")}</p>
      )}
    </section>
  );
}
