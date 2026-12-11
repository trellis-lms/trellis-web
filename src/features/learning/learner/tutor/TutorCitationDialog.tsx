"use client";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { learnerCanReadSource } from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { LessonSaveItems } from "../library/LessonSaveItems";
export function TutorCitationDialog({ sourceId, onClose }: { sourceId: string | null; onClose: () => void }) {
  const t = useTranslations("learnerTutor"),
    preview = useLearnerPreview();
  const source = preview.model.sources.find(
    (item) =>
      item.id === sourceId && learnerCanReadSource(preview.model, preview.persona, preview.access, item),
  );
  return (
    <Dialog
      isOpen={sourceId !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogHeader title={source?.title ?? t("sourceUnavailable")} />
      {source ? (
        <section className="mt-4 space-y-4">
          <p className="text-xs text-fg-muted">{t("edition", { version: source.version })}</p>
          <blockquote className="border-l-2 border-brand pl-4 text-sm leading-relaxed">
            {source.paragraph}
          </blockquote>
          <Button label={t("openLesson")} size="sm" href={R.lesson(source.courseSlug, source.lessonId)} />
          <LessonSaveItems sourceIds={[source.id]} />
        </section>
      ) : (
        <p className="mt-4 text-sm text-fg-muted">{t("redacted")}</p>
      )}
    </Dialog>
  );
}
