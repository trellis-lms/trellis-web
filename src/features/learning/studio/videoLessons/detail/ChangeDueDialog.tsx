"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { useAppToast } from "@/shared/hooks/useAppToast";
import type { ChangeOutcome } from "./assignmentChange.types";
import { fromInput, toInput } from "./dateTimeField";

const DIALOG_WIDTH = 440;
const FIELD_ERROR = "error" as const;

type Props = {
  title: string;
  opensAt: string;
  dueAt: string;
  now?: string;
  onChangeDue: (dueAt: string) => Promise<ChangeOutcome>;
  onClose: () => void;
};

/** A new due date for one assignment; whoever keeps it decides again what is late. */
export function ChangeDueDialog({ title, opensAt, dueAt, now, onChangeDue, onClose }: Props) {
  const t = useTranslations("videoLessons.manage"),
    showToast = useAppToast();
  const [value, setValue] = useState(dueAt),
    [openedAt] = useState(() => (now ? Date.parse(now) : Date.now())),
    [isSaving, setSaving] = useState(false),
    [reason, setReason] = useState<string | null>(null);
  const time = Date.parse(value);
  const problem = !value
    ? undefined
    : time <= Date.parse(opensAt)
      ? t("dueBeforeOpening")
      : time <= openedAt
        ? t("duePassed")
        : undefined;
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader title={t("dueTitle")} subtitle={title} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-4 px-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setSaving(true);
          setReason(null);
          const outcome = await onChangeDue(value);
          setSaving(false);
          if (!outcome.ok) return setReason(outcome.reason);
          showToast({ body: t("dueDone") });
          onClose();
        }}
      >
        <DateTimeInput
          label={t("newDue")}
          value={toInput(value)}
          status={problem ? { type: FIELD_ERROR, message: problem } : undefined}
          onChange={(next) => setValue(fromInput(next))}
        />
        <p className="text-sm text-fg-muted">{t("dueNote")}</p>
        {reason ? (
          <p role="alert" className="text-sm text-danger">
            {reason}
          </p>
        ) : null}
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("keep")} onClick={onClose} />
          <Button
            type="submit"
            variant="primary"
            label={t("saveDue")}
            isLoading={isSaving}
            isDisabled={!value || Boolean(problem) || time === Date.parse(dueAt)}
          />
        </span>
      </form>
    </Dialog>
  );
}
