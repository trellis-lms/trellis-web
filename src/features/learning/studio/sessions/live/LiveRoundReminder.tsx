"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { TextArea } from "@astryxdesign/core/TextArea";
import { PARTICIPANT_STATUS, ROUND_LIMITS, ROUND_STATES } from "@/entities/examRounds/examRounds.constants";
import { useRemindRound } from "@/entities/examRounds/examRounds.queries";
import type { RoundParticipant, RoundView } from "@/entities/examRounds/examRounds.types";
import type { Locale } from "@/i18n/routing";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { Bell } from "@/ui/icons/lucide";
import { useRoundErrorText } from "./useRoundErrorText";

/** Reminds the students of an open round who can still do it; earlier reminders are listed below. */
export function LiveRoundReminder({
  round,
  participants,
}: {
  round: RoundView;
  participants: readonly RoundParticipant[];
}) {
  const t = useTranslations("examRounds"),
    locale = useLocale() as Locale;
  const [isOpen, setOpen] = useState(false);
  const students = participants.filter(
    // The server refuses a reminder to a student who handed in and has nothing running.
    (student) =>
      student.reachable &&
      student.status !== PARTICIPANT_STATUS.RESTRICTED &&
      student.status !== PARTICIPANT_STATUS.HANDED_IN,
  );
  const canRemind = round.state === ROUND_STATES.OPEN && students.length > 0;

  return (
    <div className="flex min-w-0 flex-col items-end gap-2">
      {canRemind ? (
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon icon={Bell} size="sm" />}
          label={t("remind.open", { count: students.length })}
          onClick={() => setOpen(true)}
        />
      ) : null}
      {round.reminders.length ? (
        <details className="max-w-full text-sm">
          <summary className="cursor-pointer text-right text-fg-muted">{t("remind.history")}</summary>
          <ul className="mt-2 space-y-2">
            {round.reminders.map((reminder) => (
              <li key={reminder.id} className="rounded-control border border-border bg-surface p-3">
                <p className="break-words">{reminder.text}</p>
                <p className="mt-1 text-xs text-fg-muted">
                  {t("remind.historyLine", {
                    date: formatDateTime(reminder.sentAt, locale),
                    count: reminder.recipientCount ?? 0,
                  })}
                </p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {isOpen ? <ReminderDialog round={round} students={students} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

function ReminderDialog({
  round,
  students,
  onClose,
}: {
  round: RoundView;
  students: readonly RoundParticipant[];
  onClose: () => void;
}) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    locale = useLocale() as Locale,
    toast = useAppToast();
  const { name, dueAt, closesAt } = round.settings;
  const due = dueAt ?? closesAt;
  const [text, setText] = useState(() =>
    due ? t("remind.messageDue", { name, due: formatDateTime(due, locale) }) : t("remind.message", { name }),
  );
  const remind = useRemindRound(),
    attempt = useAttemptKey(`exam-round:remind:${round.id}:${text}`);

  function send() {
    remind.mutate(
      {
        id: round.id,
        studentIds: students.map((student) => student.studentId),
        text: text.trim(),
        key: attempt.current(),
      },
      {
        onSuccess: () => {
          attempt.settle(true);
          toast({ body: t("remind.sent") });
          onClose();
        },
        onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
      },
    );
  }

  return (
    <Dialog isOpen purpose="form" width={520} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogHeader title={t("remind.title")} />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) send();
        }}
      >
        <p className="max-h-24 overflow-y-auto text-sm break-words">
          <span className="text-fg-muted">{t("remind.to")} </span>
          {formatList(
            students.map((student) => student.name || t("common.someone")),
            locale,
          )}
        </p>
        <TextArea
          label={t("remind.text")}
          value={text}
          onChange={setText}
          rows={4}
          maxLength={ROUND_LIMITS.REMINDER}
          width="100%"
        />
        <p className="text-xs text-fg-muted">{t("remind.note")}</p>
        {remind.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(remind.error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("common.cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant="primary"
            label={t("remind.send", { count: students.length })}
            isLoading={remind.isPending}
            isDisabled={!text.trim()}
          />
        </div>
      </form>
    </Dialog>
  );
}
