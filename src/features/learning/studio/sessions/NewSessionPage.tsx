"use client";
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
export function NewSessionPage() {
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview();
  const sources = preview.model.courses.filter(preview.canRead).flatMap((c) =>
    c.versioning.history
      .filter((v) => v.state === COURSE_VERSION_STATES.PUBLISHED)
      .flatMap((v) =>
        v.content.assessments.map((a) => ({
          courseSlug: c.course.slug,
          versionId: v.id,
          assessmentId: a.id,
          instructions: a.settings?.instructions,
          key: JSON.stringify([c.course.slug, v.id, a.id]),
          label: `${c.course.title} · v${v.number} · ${a.title}`,
        })),
      ),
  );
  const [selected, setSelected] = useState(sources[0]?.key ?? ""),
    [dirty, setDirty] = useState(false),
    [nextSource, setNextSource] = useState<string | null>(null);
  const source = sources.find((s) => s.key === selected);
  if (!canManageSession(preview.persona) || !source) return <EmptyState title={t("empty")} />;
  return (
    <section className="min-w-0 space-y-5">
      <Button variant="ghost" size="sm" label={t("back")} href={STUDIO_ROUTES.studioSessions} />
      <h1 className="text-2xl font-semibold">{t("create")}</h1>
      <Selector
        label={t("source")}
        value={selected}
        options={sources.map((s) => ({ value: s.key, label: s.label }))}
        onChange={(key) => {
          if (key === selected) return;
          if (dirty) setNextSource(key);
          else setSelected(key);
        }}
      />
      <SessionSettingsForm
        key={source.key}
        isNew
        onDirtyChange={setDirty}
        session={{
          id: NEW_SESSION_ID,
          ...source,
          revision: 0,
          policyRevision: 1,
          state: SESSION_STATES.DRAFT,
          settings: {
            ...defaultSessionSettings(""),
            ...(source.instructions ? { instructions: source.instructions } : {}),
          },
          participants: [],
          releases: [],
          receipts: [],
        }}
      />
      {nextSource ? (
        <Dialog
          isOpen
          purpose="form"
          onOpenChange={(open) => {
            if (!open) setNextSource(null);
          }}
        >
          <DialogHeader title={t("changeSource")} />
          <section className="space-y-4 p-5">
            <p className="text-sm">{t("changeSourceNote")}</p>
            <footer className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" label={t("cancel")} onClick={() => setNextSource(null)} />
              <Button
                label={t("discardAndChange")}
                onClick={() => {
                  setSelected(nextSource);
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
