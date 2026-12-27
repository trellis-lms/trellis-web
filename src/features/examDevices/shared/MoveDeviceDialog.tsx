"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { useRecoverDevice } from "@/entities/examPapers/examPapers.queries";
import { ROUND_ERROR_MESSAGES, ROUND_LIMITS } from "@/entities/examRounds/examRounds.constants";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

/** Lets one running paper move to another device, for a reason that is kept. */
export function MoveDeviceDialog({
  attemptId,
  name,
  onClose,
}: {
  attemptId: string;
  name: string;
  onClose: () => void;
}) {
  const t = useTranslations("examRounds"),
    tAll = useTranslations(),
    toast = useAppToast();
  const [reason, setReason] = useState("");
  const move = useRecoverDevice();
  const isReady = Boolean(reason.trim());

  return (
    <Dialog isOpen purpose="form" onOpenChange={(open) => (open || move.isPending ? undefined : onClose())}>
      <DialogHeader title={t("participants.moveDeviceTitle", { name })} />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isReady || move.isPending) return;
          move.mutate(
            { attemptId, reason: reason.trim() },
            {
              onSuccess: () => {
                toast({ body: t("participants.moveDeviceDone", { name }) });
                onClose();
              },
              onError: (error) =>
                toast({
                  tone: TOAST_TONES.ERROR,
                  body: getApiErrorMessage(error, tAll, {
                    codeMessages: ROUND_ERROR_MESSAGES,
                    validationMessages: ROUND_ERROR_MESSAGES,
                  }),
                }),
            },
          );
        }}
      >
        <p className="text-sm text-fg-muted">{t("participants.moveDeviceNote")}</p>
        <TextArea
          label={t("actions.reason")}
          value={reason}
          onChange={setReason}
          rows={3}
          maxLength={ROUND_LIMITS.REASON}
          width="100%"
          isRequired
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("common.cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant="primary"
            label={t("participants.confirm")}
            isLoading={move.isPending}
            isDisabled={!isReady}
          />
        </div>
      </form>
    </Dialog>
  );
}
