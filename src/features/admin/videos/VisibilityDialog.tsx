"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VISIBILITY_REASON_MAX_LENGTH } from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { useSetVideoVisibility } from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { fieldError } from "@/shared/lib/formStatus";

/** The video being changed; `hidden` is the state asked for. */
export type VisibilityTarget = { videoId: string; title: string; hidden: boolean };

export function VisibilityDialog({ target, onClose }: { target: VisibilityTarget; onClose: () => void }) {
  const t = useTranslations("publicVideos.admin.dialog");
  const [reason, setReason] = useState("");
  const [isMissing, setIsMissing] = useState(false);
  const save = useSetVideoVisibility();
  const feedback = useMutationFeedback({ success: target.hidden ? t("hiddenDone") : t("shownDone") });
  const close = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  function submit() {
    const text = reason.trim();
    if (!text) {
      setIsMissing(true);
      return;
    }
    save.mutate(
      { videoId: target.videoId, body: { hidden: target.hidden, reason: text } },
      {
        onSuccess: (data) => {
          feedback.onSuccess(data);
          onClose();
        },
        onError: feedback.onError,
      },
    );
  }

  return (
    <Dialog isOpen purpose="form" onOpenChange={close}>
      <DialogHeader title={target.hidden ? t("hideTitle") : t("showTitle")} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-4 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <p className="text-sm font-semibold break-words">{target.title}</p>
        <p className="text-sm text-fg-muted">{target.hidden ? t("hideNote") : t("showNote")}</p>
        <TextArea
          label={t("reason")}
          value={reason}
          maxLength={VISIBILITY_REASON_MAX_LENGTH}
          onChange={(value) => {
            setReason(value);
            setIsMissing(false);
          }}
          status={fieldError(isMissing ? t("reasonRequired") : undefined)}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" label={t("cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant={target.hidden ? "destructive" : "primary"}
            label={target.hidden ? t("hide") : t("show")}
            isLoading={save.isPending}
          />
        </div>
      </form>
    </Dialog>
  );
}
