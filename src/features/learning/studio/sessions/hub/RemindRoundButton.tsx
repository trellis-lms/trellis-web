"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { SESSION_ACTIONS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { studentsToRemind } from "@/entities/instructor/sessions/sessionReminder.preview";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { Bell } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { RemindDialog } from "../../shared/reminders/RemindDialog";

/** Reminds everybody who has not handed the paper in. Gone once nobody is left or the round is over. */
export function RemindRoundButton({ session }: { session: AssessmentSession }) {
  const t = useTranslations("teaching.remind"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [isOpen, setOpen] = useState(false);
  const students = studentsToRemind(preview.model, session, preview.classNow).map((item) => ({
    id: item.userId,
    name: item.name ?? item.alias,
  }));
  if (!students.length) return null;
  const { name, dueAt, closesAt } = session.settings;
  const due = dueAt || closesAt;
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        icon={<Icon icon={Bell} size="sm" />}
        label={t("open", { count: students.length })}
        onClick={() => setOpen(true)}
      />
      {isOpen ? (
        <RemindDialog
          students={students}
          message={
            due
              ? t("examMessage", { title: name, due: formatDateTime(due, locale) })
              : t("examMessageNoDue", { title: name })
          }
          sent={session.reminders}
          onSend={async (reminder) =>
            (
              await preview.applySession(
                {
                  kind: SESSION_ACTIONS.REMIND,
                  sessionId: session.id,
                  expectedRevision: session.revision,
                  reason: "",
                  confirmed: true,
                  ...reminder,
                },
                preview.generation,
              )
            ).ok
          }
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
