"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_BODY_MAX,
  NOTIFICATION_COMPOSE_SEVERITIES,
  NOTIFICATION_ERROR_MESSAGES,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_STATUSES,
  NOTIFICATION_TITLE_MAX,
  type NotificationAudience,
  type NotificationSeverity,
} from "@/entities/notification/notification.constants";
import {
  useCreateNotification,
  useNotificationView,
  usePublishNotification,
  useUpdateNotification,
} from "@/entities/notification/notification.queries";
import type { NotificationView } from "@/entities/notification/notification.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { fieldError } from "@/shared/lib/formStatus";
import { randomId } from "@/shared/lib/id";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { NOTICE_BODY_ROWS, NOTICE_DIALOG_WIDTH } from "./adminNotices.constants";

const COMPOSE_ATTEMPT_PREFIX = "compose-";
const AUDIENCE_OPTIONS = [NOTIFICATION_AUDIENCES.ALL, NOTIFICATION_AUDIENCES.STAFF] as const;
// A title ends up in list rows; a line break would break them (the backend refuses it too).
const CONTROL_CHARACTER = /\p{Cc}/u;

type Props = {
  /** Set to edit that notice; absent to compose a new one. */
  notificationCode?: string;
  onClose: () => void;
};

/** The shell: loads the notice being edited, then mounts the form with that snapshot as its start. */
export function NoticeComposeDialog({ notificationCode, onClose }: Props) {
  const t = useTranslations("notification.admin");
  const tAll = useTranslations();
  const isEditing = notificationCode !== undefined;
  const view = useNotificationView(notificationCode ?? "");

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} purpose="form" width={NOTICE_DIALOG_WIDTH}>
      <DialogHeader
        title={t(isEditing ? "form.editTitle" : "form.createTitle")}
        onOpenChange={(open) => !open && onClose()}
      />
      {!isEditing ? (
        <NoticeForm onClose={onClose} />
      ) : view.isPending ? (
        <div className="flex flex-col gap-4 px-4 py-5">
          <Skeleton className="h-10 w-full rounded-control" />
          <Skeleton className="h-32 w-full rounded-control" />
        </div>
      ) : view.isError ? (
        <ErrorState
          title={t("form.loadFailed")}
          description={getApiErrorMessage(view.error, tAll, { codeMessages: NOTIFICATION_ERROR_MESSAGES })}
          retryLabel={tAll("common.actions.retry")}
          onRetry={() => void view.refetch()}
        />
      ) : (
        <NoticeForm initial={view.data} onClose={onClose} />
      )}
    </Dialog>
  );
}

function NoticeForm({ initial, onClose }: { initial?: NotificationView; onClose: () => void }) {
  const t = useTranslations("notification.admin");
  const tSeverity = useTranslations("notification.severity");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [severity, setSeverity] = useState<NotificationSeverity>(
    initial?.severity ?? NOTIFICATION_SEVERITIES.INFO,
  );
  const [audience, setAudience] = useState<NotificationAudience>(
    initial?.audience ?? NOTIFICATION_AUDIENCES.ALL,
  );
  const [submitted, setSubmitted] = useState(false);
  // Once the draft exists, a failed "post" retries from it instead of creating a second draft.
  const [saved, setSaved] = useState<NotificationView | undefined>(initial);
  const [attemptId] = useState(() => randomId(COMPOSE_ATTEMPT_PREFIX));

  const create = useCreateNotification();
  const update = useUpdateNotification();
  const publish = usePublishNotification(`${attemptId}:publish`);
  const isBusy = create.isPending || update.isPending || publish.isPending;
  const onSaved = useMutationFeedback({
    success: (view: NotificationView) =>
      t(initial ? "toast.updated" : "toast.created", { title: view.title }),
    error: { codeMessages: NOTIFICATION_ERROR_MESSAGES },
  });
  const onPublished = useMutationFeedback({
    success: t("toast.published"),
    error: { codeMessages: NOTIFICATION_ERROR_MESSAGES },
  });

  const trimmedTitle = title.trim();
  const trimmedBody = body.trim();
  const titleError = !trimmedTitle
    ? t("form.titleRequired")
    : title.length > NOTIFICATION_TITLE_MAX
      ? t("form.titleTooLong", { max: NOTIFICATION_TITLE_MAX })
      : CONTROL_CHARACTER.test(title)
        ? t("form.titleSingleLine")
        : undefined;
  const bodyError = !trimmedBody
    ? t("form.bodyRequired")
    : body.length > NOTIFICATION_BODY_MAX
      ? t("form.bodyTooLong", { max: NOTIFICATION_BODY_MAX })
      : undefined;

  async function submit(publishNow: boolean) {
    setSubmitted(true);
    if (titleError || bodyError || isBusy) return;
    const content = { title: trimmedTitle, body: trimmedBody, severity, audience };
    let current = saved;
    try {
      current = saved
        ? await update.mutateAsync({ notificationCode: saved.code, version: saved.version, content })
        : await create.mutateAsync(content);
      setSaved(current);
    } catch (error) {
      onSaved.onError(error);
      return;
    }
    if (!publishNow) {
      onSaved.onSuccess(current);
      onClose();
      return;
    }
    try {
      await publish.mutateAsync(current.code);
    } catch (error) {
      // The draft is saved; say so, and keep the form open so posting can be retried.
      onSaved.onSuccess(current);
      onPublished.onError(error);
      return;
    }
    onPublished.onSuccess(current);
    onClose();
  }

  const status = saved?.status ?? NOTIFICATION_STATUSES.DRAFT;
  const canPublish = status !== NOTIFICATION_STATUSES.PUBLISHED;

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void submit(false);
      }}
      noValidate
      className="flex flex-col gap-4 px-4 py-5"
    >
      <TextInput
        label={t("form.titleLabel")}
        value={title}
        onChange={setTitle}
        isRequired
        isDisabled={isBusy}
        status={submitted ? fieldError(titleError) : undefined}
        statusVariant="detached"
      />
      <TextArea
        label={t("form.bodyLabel")}
        value={body}
        onChange={setBody}
        rows={NOTICE_BODY_ROWS}
        isRequired
        isDisabled={isBusy}
        status={submitted ? fieldError(bodyError) : undefined}
        statusVariant="detached"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Selector
          label={t("form.severityLabel")}
          value={severity}
          options={NOTIFICATION_COMPOSE_SEVERITIES.map((value) => ({ value, label: tSeverity(value) }))}
          onChange={(next) => setSeverity(next as NotificationSeverity)}
          isDisabled={isBusy}
        />
        <Selector
          label={t("form.audienceLabel")}
          value={audience}
          options={AUDIENCE_OPTIONS.map((value) => ({ value, label: t(`audience.${value}`) }))}
          onChange={(next) => setAudience(next as NotificationAudience)}
          isDisabled={isBusy}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button label={t("form.cancel")} onClick={onClose} isDisabled={isBusy} />
        <Button
          type="submit"
          variant={canPublish ? "secondary" : "primary"}
          label={t(canPublish ? "form.saveDraft" : "form.save")}
          isLoading={isBusy && !publish.isPending}
        />
        {canPublish ? (
          <Button
            variant="primary"
            label={t("form.saveAndPublish")}
            isLoading={publish.isPending}
            isDisabled={isBusy && !publish.isPending}
            onClick={() => void submit(true)}
          />
        ) : null}
      </div>
    </form>
  );
}
