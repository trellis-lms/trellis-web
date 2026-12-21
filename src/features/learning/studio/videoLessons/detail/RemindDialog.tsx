"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CHAT_ACTIONS, CHAT_TEXT_LIMIT } from "@/entities/messaging/messaging.constants";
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

/** One message to each student who has not finished, in their own thread with the teacher. */
export function RemindDialog({ students, lesson, assignment, onClose }: Props) {
  const t = useTranslations("videoLessons.detail.remind"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    showToast = useAppToast();
  const [text, setText] = useState(() =>
    t("message", { title: lesson.title, due: formatDateTime(assignment.dueAt, locale) }),
  );

  function sendTo(studentId: string): boolean {
    const thread = preview.applyChat({ kind: CHAT_ACTIONS.START, peerId: studentId }, preview.userId);
    if (!thread.ok || !thread.threadId) return false;
    const sent = preview.applyChat(
      {
        kind: CHAT_ACTIONS.SEND,
        threadId: thread.threadId,
        draft: { text: text.trim(), media: [], replyToId: null },
      },
      preview.userId,
    );
    if (!sent.ok || !sent.messageId) return false;
    return preview.applyChat(
      { kind: CHAT_ACTIONS.SETTLE, messageId: sent.messageId, success: true },
      preview.userId,
    ).ok;
  }

  function send() {
    const reached = students.filter((student) => sendTo(student.id)).length;
    if (reached < students.length) {
      showToast({ body: t("failed", { count: students.length - reached }), tone: TOAST_TONES.ERROR });
      if (!reached) return;
    } else showToast({ body: t("sent", { count: reached }) });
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
          maxLength={CHAT_TEXT_LIMIT}
          width="100%"
        />
        <p className="text-xs text-fg-muted">{t("note")}</p>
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
