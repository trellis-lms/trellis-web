"use client";
import { sessionSourceFields } from "@/entities/instructor/sessions/assessmentSession.source";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import { canReadStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import { NEW_SESSION_ID } from "@/entities/instructor/sessions/assessmentSession.constants";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { COURSE_VERSION_STATES } from "@/entities/instructor/courses/courseVersion.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import { defaultSessionSettings } from "@/entities/instructor/sessions/assessmentSession.defaults";
import { canManageSession } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { SessionSettingsForm } from "./SessionSettingsForm";
/** `assessmentId` preselects that exam (its latest revision) when it arrives from the exam list. */
export function NewSessionPage({ assessmentId }: { assessmentId?: string }) {
  const t = useTranslations("instructor.sessions"),
    tExams = useTranslations("instructor.exams"),
    tRuntime = useTranslations("importFirst.runtime"),
    preview = useInstructorPreview();
  const sources = preview.model.courses.filter(preview.canRead).flatMap((c) =>
    c.versioning.history
      .filter((v) => v.state === COURSE_VERSION_STATES.PUBLISHED)
      .flatMap((v) =>
        v.content.assessments.map((a) => ({
          source: {
            kind: "course",
            courseSlug: c.course.slug,
            versionId: v.id,
            assessmentId: a.id,
          } as AssessmentSource,
          instructions: a.settings?.instructions,
          key: JSON.stringify([c.course.slug, v.id, a.id]),
          label: `${c.course.title} · v${v.number} · ${a.title}`,
        })),
      ),
  );
  sources.push(
    ...preview.model.standaloneAssessments.flatMap((definition) =>
      definition.revisions.flatMap((revision) => {
        const source: AssessmentSource = {
          kind: "standalone",
          assessmentId: definition.id,
          pinnedRevisionId: revision.id,
        };
        return canReadStandaloneAssessment(preview.model, source, preview.contentActor())
          ? [
              {
                source,
                instructions: undefined,
                key: revision.id,
                label: `${revision.title} · v${revision.number}`,
              },
            ]
          : [];
      }),
    ),
  );
  const classes = preview.model.teachingCohorts.filter(
    (c) => c.personal && !c.personal.archived && c.instructorId === preview.userId,
  );
  const [classId, setClassId] = useState(""),
    [pendingClass, setPendingClass] = useState<string | null>(null);
  const requested = sources.findLast((s) => s.source.assessmentId === assessmentId);
  const [selected, setSelected] = useState(requested?.key ?? sources[0]?.key ?? ""),
    [dirty, setDirty] = useState(false),
    [nextSource, setNextSource] = useState<string | null>(null);
  const source = sources.find((s) => s.key === selected);
  if (!canManageSession(preview.persona) || !source) return <EmptyState title={t("empty")} />;
  return (
    <section className="min-w-0 space-y-5">
      <Button variant="ghost" size="sm" label={tExams("title")} href={STUDIO_ROUTES.studioAssessments} />
      <h1 className="text-2xl font-semibold">{t("create")}</h1>
      <Selector
        label={t("source")}
        value={selected}
        options={sources.map((s) => ({ value: s.key, label: s.label }))}
        onChange={(key) => {
          if (key === selected) return;
          setPendingClass(null);
          if (dirty) setNextSource(key);
          else setSelected(key);
        }}
      />
      {source.source.kind === "standalone" ? (
        <Selector
          label={tRuntime("personalClass")}
          value={classId}
          onChange={(value) => {
            if (dirty) {
              setPendingClass(value);
              setNextSource(selected);
            } else setClassId(value);
          }}
          options={[
            { value: "", label: tRuntime("chooseClass") },
            ...classes.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      ) : null}
      {source.source.kind === "standalone" && !classes.some((c) => c.id === classId) ? (
        <p className="text-sm text-fg-muted">{tRuntime("classRequired")}</p>
      ) : (
        <SessionSettingsForm
          key={`${source.key}:${classId}`}
          isNew
          onDirtyChange={setDirty}
          session={{
            id: NEW_SESSION_ID,
            ...sessionSourceFields(source.source),
            assessmentId: source.source.assessmentId,
            classId: source.source.kind === "standalone" ? classId : undefined,
            revision: 0,
            policyRevision: 1,
            state: SESSION_STATES.DRAFT,
            settings: {
              ...defaultSessionSettings(""),
              ...(source.instructions ? { instructions: source.instructions } : {}),
            },
            participants: [],
            releases: [],
          }}
        />
      )}
      {nextSource ? (
        <Dialog
          isOpen
          purpose="form"
          onOpenChange={(open) => {
            if (!open) {
              setNextSource(null);
              setPendingClass(null);
            }
          }}
        >
          <DialogHeader title={t("changeSource")} />
          <section className="space-y-4 p-5">
            <p className="text-sm">{t("changeSourceNote")}</p>
            <footer className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                label={t("cancel")}
                onClick={() => {
                  setNextSource(null);
                  setPendingClass(null);
                }}
              />
              <Button
                label={t("discardAndChange")}
                onClick={() => {
                  setSelected(nextSource);
                  if (pendingClass !== null) setClassId(pendingClass);
                  setPendingClass(null);
                  setDirty(false);
                  setNextSource(null);
                }}
              />
            </footer>
          </section>
        </Dialog>
      ) : null}
    </section>
  );
}
