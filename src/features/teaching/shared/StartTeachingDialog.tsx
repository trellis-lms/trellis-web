"use client";

import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { TEACHING_ERROR_MESSAGES } from "@/entities/teaching/teaching.constants";
import { useStartTeaching } from "@/entities/teaching/teaching.queries";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";

// Starting to teach destroys nothing, unlike the usual confirmation.
const ACTION_VARIANT = "primary";

/** Says what teaching brings; nothing happens until it is confirmed. */
export function StartTeachingDialog({ onStarted, onClose }: { onStarted: () => void; onClose: () => void }) {
  const t = useTranslations("auth.teaching");
  const start = useStartTeaching();
  const feedback = useMutationFeedback({
    success: t("started"),
    error: { codeMessages: TEACHING_ERROR_MESSAGES },
  });

  return (
    <AlertDialog
      isOpen
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={t("confirmTitle")}
      description={t("confirmBody")}
      actionLabel={t("confirm")}
      actionVariant={ACTION_VARIANT}
      cancelLabel={t("cancel")}
      isActionLoading={start.isPending}
      onAction={() =>
        start.mutate(undefined, {
          onSuccess: (result) => {
            feedback.onSuccess(result);
            onClose();
            onStarted();
          },
          onError: (error) => {
            feedback.onError(error);
            onClose();
          },
        })
      }
    />
  );
}
