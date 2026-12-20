"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { NOTIFICATION_ERROR_MESSAGES } from "@/entities/notification/notification.constants";
import { useArchiveNotification, usePublishNotification } from "@/entities/notification/notification.queries";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { NOTICE_ACTIONS, NOTICE_DIALOG_WIDTH } from "./adminNotices.constants";

type Props = {
  kind: typeof NOTICE_ACTIONS.PUBLISH | typeof NOTICE_ACTIONS.ARCHIVE;
  notice: { code: string; title: string; audienceLabel: string };
  onClose: () => void;
};

/** Posting reaches readers and archiving hides the notice from them, so both ask first. */
export function NoticeConfirmDialog({ kind, notice, onClose }: Props) {
  const t = useTranslations("notification.admin");
  const publish = usePublishNotification(`${notice.code}:publish`);
  const archive = useArchiveNotification();
  const action = kind === NOTICE_ACTIONS.PUBLISH ? publish : archive;
  const feedback = useMutationFeedback({
    success: kind === NOTICE_ACTIONS.PUBLISH ? t("toast.published") : t("toast.archived"),
    error: { codeMessages: NOTIFICATION_ERROR_MESSAGES },
  });

  function changeOpen(open: boolean) {
    // A request in flight cannot be taken back, so the dialog stays until it answers.
    if (!open && !action.isPending) onClose();
  }

  function confirm() {
    if (action.isPending) return;
    action.mutate(notice.code, {
      onSuccess: (data) => {
        feedback.onSuccess(data);
        onClose();
      },
      onError: feedback.onError,
    });
  }

  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={NOTICE_DIALOG_WIDTH}>
      <DialogHeader title={t(`confirm.${kind}Title`)} onOpenChange={changeOpen} />
      <div className="flex flex-col gap-4 px-4 py-5">
        <p className="text-sm text-fg">
          {t(`confirm.${kind}Body`, { title: notice.title, audience: notice.audienceLabel })}
        </p>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("confirm.cancel")} onClick={onClose} isDisabled={action.isPending} />
          <Button
            variant={kind === NOTICE_ACTIONS.ARCHIVE ? "destructive" : "primary"}
            label={t(`actions.${kind}`)}
            isLoading={action.isPending}
            onClick={confirm}
          />
        </div>
      </div>
    </Dialog>
  );
}
