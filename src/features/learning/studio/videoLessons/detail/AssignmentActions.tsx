"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import type { ChangeOutcome } from "./assignmentChange.types";

// The date field is heavy and most visits never open it.
const ChangeDueDialog = dynamic(() => import("./ChangeDueDialog").then((module) => module.ChangeDueDialog), {
  loading: () => null,
});

type Props = {
  title: string;
  opensAt: string;
  dueAt: string;
  started: number;
  students: number;
  /** The time the new date must be after; the clock when the dialog opens if absent. */
  now?: string;
  onChangeDue: (dueAt: string) => Promise<ChangeOutcome>;
  onCancel: () => Promise<ChangeOutcome>;
};

/** What the teacher can still change about an assignment: its due date, or whether it stands at all. */
export function AssignmentActions({ started, students, onCancel, ...due }: Props) {
  const t = useTranslations("videoLessons.manage"),
    showToast = useAppToast();
  const [isMoving, setMoving] = useState(false),
    [isCancelling, setCancelling] = useState(false),
    [isSending, setSending] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" label={t("changeDue")} onClick={() => setMoving(true)} />
      <Button
        variant="secondary"
        size="sm"
        label={t("cancelAssignment")}
        onClick={() => setCancelling(true)}
      />
      {isMoving ? <ChangeDueDialog {...due} onClose={() => setMoving(false)} /> : null}
      <AlertDialog
        isOpen={isCancelling}
        onOpenChange={setCancelling}
        title={t("cancelTitle")}
        description={t("cancelNote", { started, students })}
        actionLabel={t("cancelAssignment")}
        cancelLabel={t("keep")}
        isActionLoading={isSending}
        onAction={async () => {
          setSending(true);
          const outcome = await onCancel();
          showToast(
            outcome.ok ? { body: t("cancelDone") } : { body: outcome.reason, tone: TOAST_TONES.ERROR },
          );
          setSending(false);
          setCancelling(false);
        }}
      />
    </div>
  );
}
