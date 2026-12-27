"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ROUND_LIMITS } from "@/entities/examRounds/examRounds.constants";
import {
  useInvalidateParticipants,
  useRestrictParticipants,
  useSetAlias,
} from "@/entities/examRounds/examRounds.queries";
import type { RoundParticipant } from "@/entities/examRounds/examRounds.types";
import { useRecoverDevice } from "@/entities/examPapers/examPapers.queries";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useRoundErrorText } from "./useRoundErrorText";
import { useSeatName } from "./useSeatName";

export const PARTICIPANT_ACTIONS = {
  RESTRICT: "restrict",
  RESTORE: "restore",
  ALIAS: "alias",
  INVALIDATE: "invalidate",
  MOVE_DEVICE: "moveDevice",
} as const;
export type ParticipantAction = (typeof PARTICIPANT_ACTIONS)[keyof typeof PARTICIPANT_ACTIONS];

/** Restricting, restoring, renaming, voiding and moving a paper all need a reason, which is kept. */
export function ParticipantDialog({
  roundId,
  action,
  student,
  onClose,
}: {
  roundId: string;
  action: ParticipantAction;
  student: RoundParticipant;
  onClose: () => void;
}) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const [reason, setReason] = useState(""),
    [alias, setAlias] = useState(student.alias ?? "");
  const restrict = useRestrictParticipants(),
    rename = useSetAlias(),
    invalidate = useInvalidateParticipants(),
    move = useRecoverDevice();
  const isAlias = action === PARTICIPANT_ACTIONS.ALIAS;
  const isInvalidation = action === PARTICIPANT_ACTIONS.INVALIDATE;
  const isMove = action === PARTICIPANT_ACTIONS.MOVE_DEVICE;
  const running = isMove ? move : isAlias ? rename : isInvalidation ? invalidate : restrict;
  const { studentId, guestId } = student,
    seat = { studentId, guestId };
  const name = useSeatName()(student);
  // An empty alias takes the name away, so only the reason is needed.
  const isReady = Boolean(reason.trim());

  function run() {
    const onSuccess = () => {
      toast({ body: t("participants.saved") });
      onClose();
    };
    if (isMove) {
      // The action is only offered for a row with a running paper.
      if (student.runningAttemptId)
        move.mutate(
          { attemptId: student.runningAttemptId, reason: reason.trim() },
          {
            onSuccess: () => {
              toast({ body: t("participants.moveDeviceDone", { name }) });
              onClose();
            },
            onError: (error) => toast({ tone: TOAST_TONES.ERROR, body: errorText(error) }),
          },
        );
    } else if (isAlias)
      rename.mutate({ id: roundId, seat, alias: alias.trim(), reason: reason.trim() }, { onSuccess });
    else if (isInvalidation) invalidate.mutate({ id: roundId, seat, reason: reason.trim() }, { onSuccess });
    else
      restrict.mutate(
        {
          id: roundId,
          seat,
          reason: reason.trim(),
          restrict: action === PARTICIPANT_ACTIONS.RESTRICT,
        },
        { onSuccess },
      );
  }

  return (
    <Dialog isOpen purpose="form" onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogHeader title={t(`participants.${action}Title`, { name })} />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (isReady) run();
        }}
      >
        <p className="text-sm text-fg-muted">{t(`participants.${action}Note`)}</p>
        {isAlias ? (
          <TextInput
            label={t("participants.aliasLabel")}
            value={alias}
            onChange={(value) => setAlias(value.slice(0, ROUND_LIMITS.ALIAS))}
          />
        ) : null}
        <TextArea
          label={t("actions.reason")}
          value={reason}
          onChange={setReason}
          rows={3}
          maxLength={ROUND_LIMITS.REASON}
          width="100%"
        />
        {running.error && !isMove ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(running.error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("common.cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant={action === PARTICIPANT_ACTIONS.RESTRICT || isInvalidation ? "destructive" : "primary"}
            label={t("participants.confirm")}
            isLoading={running.isPending}
            isDisabled={!isReady}
          />
        </div>
      </form>
    </Dialog>
  );
}
