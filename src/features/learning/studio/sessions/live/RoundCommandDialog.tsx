"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { ROUND_ERROR_CODES, ROUND_LIMITS } from "@/entities/examRounds/examRounds.constants";
import { runningOf } from "@/entities/examRounds/examRounds.problem";
import { useArchiveRound, useCancelRound, useCloseRound } from "@/entities/examRounds/examRounds.queries";
import type { RoundView } from "@/entities/examRounds/examRounds.types";
import { ApiError } from "@/shared/api/apiError";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useRoundErrorText } from "./useRoundErrorText";

export const ROUND_COMMANDS = { CLOSE: "close", CANCEL: "cancel", ARCHIVE: "archive" } as const;
export type RoundCommand = (typeof ROUND_COMMANDS)[keyof typeof ROUND_COMMANDS];

const TEXT = {
  close: { title: "closeTitle", note: "closeNote", done: "closed" },
  cancel: { title: "cancelTitle", note: "cancelNote", done: "cancelled" },
  archive: { title: "archiveTitle", note: "archiveNote", done: "archived" },
} as const;

/** Asks for the reason, then closes, cancels or archives; a refusal leaves the reason in place. */
export function RoundCommandDialog({
  round,
  command,
  onClose,
}: {
  round: RoundView;
  command: RoundCommand;
  onClose: () => void;
}) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const [reason, setReason] = useState("");
  const close = useCloseRound(),
    cancel = useCancelRound(),
    archive = useArchiveRound();
  const running =
    command === ROUND_COMMANDS.CLOSE ? close : command === ROUND_COMMANDS.CANCEL ? cancel : archive;
  const isAsked = ApiError.is(close.error, ROUND_ERROR_CODES.ATTEMPTS_RUNNING);
  const text = TEXT[command];

  function run() {
    const input = { id: round.id, version: round.version ?? 0, reason: reason.trim() };
    const onSuccess = () => {
      toast({ body: t(`actions.${text.done}`) });
      onClose();
    };
    if (command === ROUND_COMMANDS.CLOSE) close.mutate({ ...input, confirmRunning: isAsked }, { onSuccess });
    else if (command === ROUND_COMMANDS.CANCEL) cancel.mutate(input, { onSuccess });
    else archive.mutate(input, { onSuccess });
  }

  return (
    <Dialog isOpen purpose="form" onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogHeader title={t(`actions.${text.title}`)} />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (reason.trim()) run();
        }}
      >
        <p className="text-sm text-fg-muted">{t(`actions.${text.note}`)}</p>
        <TextArea
          label={t("actions.reason")}
          value={reason}
          onChange={setReason}
          rows={3}
          maxLength={ROUND_LIMITS.REASON}
          width="100%"
        />
        {isAsked ? (
          <p role="alert" className="rounded-control bg-warning-subtle p-3 text-sm">
            {t("actions.running", { count: runningOf(close.error) })}
          </p>
        ) : running.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(running.error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("common.cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant={command === ROUND_COMMANDS.ARCHIVE ? "primary" : "destructive"}
            label={isAsked ? t("actions.closeAnyway") : t(`actions.${command}`)}
            isLoading={running.isPending}
            isDisabled={!reason.trim()}
          />
        </div>
      </form>
    </Dialog>
  );
}
