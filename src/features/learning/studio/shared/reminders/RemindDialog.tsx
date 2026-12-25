"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { INBOX_LIMITS } from "@/entities/instructor/inbox/inbox.constants";
import type { Reminder } from "@/entities/instructor/inbox/inbox.types";
import type { Locale } from "@/i18n/routing";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

/** Whether it went through and, when it is known, why not. */
type RemindResult = { ok: boolean; reason?: string };

type Props = {
  students: readonly { id: string; name: string }[];
  /** What the message box starts with. */
  message: string;
  /** Reminders already sent for the same work, oldest first. */
  sent: readonly Reminder[] | undefined;
  onSend: (reminder: Pick<Reminder, "studentIds" | "text">) => RemindResult | Promise<RemindResult>;
  onClose: () => void;
};

/** One reminder to every student who still owes the work; it reaches each of them in the bell. */
export function RemindDialog({ students, message, sent, onSend, onClose }: Props) {
  const t = useTranslations("teaching.remind"),
    locale = useLocale() as Locale,
    showToast = useAppToast();
  const [text, setText] = useState(message),
    [isSending, setSending] = useState(false);
  const lastAt = sent?.at(-1)?.at;

  async function send() {
    setSending(true);
    const { ok, reason } = await onSend({ studentIds: students.map((student) => student.id), text });
    setSending(false);
    if (!ok) {
      showToast({ body: reason ?? t("failed", { count: students.length }), tone: TOAST_TONES.ERROR });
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
          maxLength={INBOX_LIMITS.REMINDER}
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
            isLoading={isSending}
            isDisabled={!text.trim() || isSending}
            onClick={() => void send()}
          />
        </div>
      </div>
    </Dialog>
  );
}
