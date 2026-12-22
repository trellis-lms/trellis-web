"use client";
import { useState, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { SESSION_ACTIONS } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { SessionCommand } from "@/entities/instructor/sessions/assessmentSession.types";
import type { InstructorError, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { INSTRUCTOR_ACTION_DELAY } from "@/entities/instructor/model/instructor.constants";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
/** The actions that end something say what ends; every other one shares the general warning. */
const IMPACT_KEYS = {
  [SESSION_ACTIONS.CLOSE]: "closeImpact",
  [SESSION_ACTIONS.CANCEL]: "cancelImpact",
  [SESSION_ACTIONS.ARCHIVE]: "archiveImpact",
  [SESSION_ACTIONS.RELEASE]: "releaseImpact",
} as const;

export function SessionCommandDialog({
  command,
  affected = [],
  onClose,
  onSuccess,
}: {
  command: SessionCommand;
  affected?: string[];
  onClose: () => void;
  onSuccess?: (result: Extract<InstructorResult, { ok: true }>) => void;
}) {
  const t = useTranslations("instructor.sessions"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [reason, setReason] = useState(command.reason),
    [error, setError] = useState<InstructorError | null>(null),
    [pending, setPending] = useState(false);
  const busy = useRef(false);
  // Releasing changes no grade, so there is nothing to explain.
  const asksReason = command.kind !== SESSION_ACTIONS.RELEASE;
  async function apply() {
    if (busy.current || (asksReason && !reason.trim())) return;
    busy.current = true;
    setPending(true);
    setError(null);
    const generation = preview.generation;
    await new Promise((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = await preview.applySession({ ...command, reason, confirmed: true }, generation);
    busy.current = false;
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSuccess?.(result);
    onClose();
  }
  return (
    <Dialog
      isOpen
      purpose="form"
      onOpenChange={(value) => {
        if (!value && !pending) onClose();
      }}
    >
      <DialogHeader
        title={t(`actions.${command.kind}`)}
        onOpenChange={(value) => {
          if (!value && !pending) onClose();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5">
        <p className="text-sm text-fg-muted">
          {t(command.kind in IMPACT_KEYS ? IMPACT_KEYS[command.kind as keyof typeof IMPACT_KEYS] : "impact")}
        </p>
        {affected.length ? (
          <ul className="max-h-48 list-inside list-disc overflow-y-auto text-sm">
            {affected.map((name, i) => (
              <li key={i} className="break-words">
                {name}
              </li>
            ))}
          </ul>
        ) : null}
        {asksReason ? (
          <TextArea label={t("reason")} value={reason} onChange={setReason} isRequired isDisabled={pending} />
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} isDisabled={pending} onClick={onClose} />
          <Button
            variant={command.kind === SESSION_ACTIONS.CANCEL ? "destructive" : "primary"}
            label={command.kind in IMPACT_KEYS ? t(`actions.${command.kind}`) : t("confirm")}
            isDisabled={asksReason && !reason.trim()}
            isLoading={pending}
            onClick={() => {
              void apply();
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}
