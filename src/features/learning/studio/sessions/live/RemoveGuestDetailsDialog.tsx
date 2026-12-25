"use client";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { useRemoveGuestDetails } from "@/entities/examRounds/examRounds.queries";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useRoundErrorText } from "./useRoundErrorText";

type Props = { roundId: string; guestId: string; name: string; onClose: () => void };

/** Forgets who a guest is, for good; their paper and score stay. */
export function RemoveGuestDetailsDialog({ roundId, guestId, name, onClose }: Props) {
  const t = useTranslations("examRounds.participants"),
    tCommon = useTranslations("examRounds.common"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const remove = useRemoveGuestDetails();
  return (
    <AlertDialog
      isOpen
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={t("removeDetailsTitle", { name })}
      description={t("removeDetailsNote")}
      actionLabel={t("removeDetails")}
      cancelLabel={tCommon("cancel")}
      isActionLoading={remove.isPending}
      onAction={() =>
        remove.mutate(
          { id: roundId, guestId },
          {
            onSuccess: () => toast({ body: t("detailsRemoved") }),
            onError: (error) => toast({ body: errorText(error), tone: TOAST_TONES.ERROR }),
            onSettled: onClose,
          },
        )
      }
    />
  );
}
