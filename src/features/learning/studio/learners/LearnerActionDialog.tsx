"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { LEARNER_ACTIONS as A } from "@/entities/instructor/learners/learnerManagement.constants";
import { INSTRUCTOR_ACTION_DELAY } from "@/entities/instructor/model/instructor.constants";
import type { ClassStudent, LearnerAction } from "@/entities/instructor/learners/learnerManagement.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function LearnerActionDialog({
  kind,
  row,
  onClose,
}: {
  kind: LearnerAction;
  row: ClassStudent;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.management"),
    tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const [reason, setReason] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null);
  const busy = useRef(false);
  async function submit() {
    if (busy.current || !confirmed) return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyLearner(
      {
        kind,
        target: row.id,
        reason,
        confirmed,
      },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (!result.ok) setError(result.error);
    else onClose();
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !busy.current) onClose();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t(`actions.${kind}`)}
        onOpenChange={(open) => {
          if (!open && !busy.current) onClose();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5" aria-busy={pending}>
        <p className="rounded-control bg-info-subtle p-3 text-sm">{t("policy")}</p>
        <p className="font-semibold">
          {row.name} · {row.email}
        </p>
        <TextArea label={t("reason")} value={reason} onChange={setReason} isRequired rows={2} />
        <p className="text-sm text-fg-muted">{t(kind === A.SUSPEND ? "suspendImpact" : "historyImpact")}</p>
        {error ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        <CheckboxInput
          size="sm"
          label={t("confirm")}
          value={confirmed}
          onChange={setConfirmed}
          isDisabled={pending}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button label={tRoot("cancel")} variant="secondary" onClick={onClose} isDisabled={pending} />
          <Button
            label={t("confirmAction")}
            variant="primary"
            onClick={submit}
            isDisabled={!confirmed || !reason.trim()}
            isLoading={pending}
          />
        </div>
      </div>
    </Dialog>
  );
}
