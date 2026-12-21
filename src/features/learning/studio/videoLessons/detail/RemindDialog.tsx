"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import {
  VIDEO_LESSON_ACTIONS,
  VIDEO_LESSON_LIMITS,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { VideoAssignment, VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { Locale } from "@/i18n/routing";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

type Props = {
  students: readonly { id: string; name: string }[];
  lesson: VideoLesson;
  assignment: VideoAssignment;
  onClose: () => void;
};

/** One reminder to every student who has not finished; it reaches each of them in the bell. */
export function RemindDialog({ students, lesson, assignment, onClose }: Props) {
  const t = useTranslations("videoLessons.detail.remind"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    showToast = useAppToast();
  const [text, setText] = useState(() =>
    t("message", { title: lesson.title, due: formatDateTime(assignment.dueAt, locale) }),
  );

  const lastAt = assignment.reminders?.at(-1)?.at;

  function send() {
    const result = preview.applyVideoLesson(
      {
        kind: VIDEO_LESSON_ACTIONS.REMIND,
        lessonId: lesson.id,
        assignmentId: assignment.id,
        studentIds: students.map((student) => student.id),
        text,
      },
      preview.generation,
    );
    if (!result.ok) {
      showToast({ body: t("failed", { count: students.length }), tone: TOAST_TONES.ERROR });
      return;
    }
    showToast({ body: t("sent", { count: students.length }) });
    onClose();
  }

  return (
    <Dialog isOpen onOpenChange={(open) => (open ? undefined : onClose())} width={520} purpose="form">
      <DialogHeader title={t("title")} onOpenChange={(open) => (open ? undefined : onClose())} />
      <div className="flex min-w-0 flex-col gap-4 p-4">
        <p className="text-sm break-words">
          <span className="text-fg-muted">{t("to")} </span>
          {formatList(
            students.map((student) => student.name),
            locale,
          )}
        </p>
        <TextArea
          label={t("text")}
          value={text}
          onChange={setText}
          rows={4}
          maxLength={VIDEO_LESSON_LIMITS.REMINDER}
          width="100%"
        />
        <p className="text-xs text-fg-muted">
          {t("note")}
          {lastAt ? ` ${t("last", { at: formatDateTime(lastAt, locale) })}` : ""}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button
            variant="primary"
            label={t("send", { count: students.length })}
            isDisabled={!text.trim()}
            onClick={send}
          />
        </div>
      </div>
    </Dialog>
  );
}
