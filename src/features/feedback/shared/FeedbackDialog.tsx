"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { TextArea } from "@astryxdesign/core/TextArea";
import { useMe } from "@/entities/auth/auth.queries";
import { feedbackApi } from "@/entities/feedback/feedback.api";
import {
  FEEDBACK_ERROR_MESSAGES,
  FEEDBACK_ERRORS,
  FEEDBACK_KINDS,
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FEEDBACK_PAGE_PATH_MAX_LENGTH,
} from "@/entities/feedback/feedback.constants";
import {
  clearFeedbackDraft,
  dropFeedbackAttempt,
  feedbackAttemptKey,
  useFeedbackDraft,
} from "@/entities/feedback/feedback.draft";
import { feedbackKeys, useIsSendingFeedback } from "@/entities/feedback/feedback.queries";
import type { FeedbackKind, SendFeedbackRequest } from "@/entities/feedback/feedback.types";
import { usePathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { ApiError, NETWORK_ERROR_STATUS } from "@/shared/api/apiError";
import { useApiErrorHandler } from "@/shared/api/errors";
import { LONG_TOAST_AUTO_HIDE_MS } from "@/shared/constants/toast";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { fieldError } from "@/shared/lib/formStatus";
import { attachablePagePath } from "@/shared/navigation/pagePath";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { usePageName } from "./usePageName";

const DIALOG_WIDTH = "34rem";
const MESSAGE_ROWS = 5;
const HORIZONTAL = "horizontal";

/** Tells the administrators about a problem or an idea, from wherever the person is. */
export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations("feedback.send");
  const tKinds = useTranslations("feedback.kinds");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const me = useMe();
  const { draft, change } = useFeedbackDraft(me.data?.id);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const queryClient = useQueryClient();
  const isSending = useIsSendingFeedback();
  const showToast = useAppToast();
  const handleApiError = useApiErrorHandler();
  const pageName = usePageName();
  const page = attachablePagePath(pathname, FEEDBACK_PAGE_PATH_MAX_LENGTH);

  const send = useMutation({
    mutationKey: feedbackKeys.send(),
    // Offline the default holds the send back and leaves the button spinning; it has to fail and say so.
    networkMode: "always",
    mutationFn: (request: SendFeedbackRequest) => feedbackApi.send(request, feedbackAttemptKey(request)),
    // Declared here rather than at the call, so they run although the dialog was closed meanwhile.
    onSuccess: () => {
      clearFeedbackDraft();
      showToast({ body: t("sent") });
    },
    onError: (error) => {
      const isUnknown = isOutcomeUnknown(error, [FEEDBACK_ERRORS.IDEMPOTENCY_IN_PROGRESS]);
      if (!isUnknown) dropFeedbackAttempt();
      if (ApiError.is(error) && error.status === NETWORK_ERROR_STATUS) {
        showToast({ body: t("offline"), tone: TOAST_TONES.ERROR, durationMs: LONG_TOAST_AUTO_HIDE_MS });
      } else {
        // The shared text of a throttled answer says how long to wait.
        handleApiError(error, { codeMessages: FEEDBACK_ERROR_MESSAGES, fallback: "feedback.send.failed" });
      }
    },
  });

  const trimmed = draft.message.trim();
  const messageError = trimmed ? undefined : t("messageRequired");
  const attached = page && draft.withPage ? page : undefined;
  const name = page ? pageName(page) : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitted(true);
    // Asked of the client, not of the render: a second click lands before the button redraws.
    if (messageError || queryClient.isMutating({ mutationKey: feedbackKeys.send() })) return;
    send.mutate(
      { kind: draft.kind, message: trimmed, uiLanguage: locale, pagePath: attached },
      { onSuccess: onClose },
    );
  }

  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("title")} onOpenChange={(open) => !open && onClose()} />
      <form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-4 px-4 py-4">
        <RadioList
          label={t("kind")}
          orientation={HORIZONTAL}
          value={draft.kind}
          isDisabled={isSending}
          onChange={(kind) => change({ kind: kind as FeedbackKind })}
        >
          {Object.values(FEEDBACK_KINDS).map((kind) => (
            <RadioListItem key={kind} value={kind} label={tKinds(kind)} />
          ))}
        </RadioList>
        <TextArea
          label={t("message")}
          placeholder={t("messageHint")}
          description={t("count", { count: draft.message.length, max: FEEDBACK_MESSAGE_MAX_LENGTH })}
          rows={MESSAGE_ROWS}
          htmlMaxLength={FEEDBACK_MESSAGE_MAX_LENGTH}
          value={draft.message}
          isDisabled={isSending}
          onChange={(message) => change({ message })}
          status={isSubmitted ? fieldError(messageError) : undefined}
          statusVariant="detached"
        />
        {page ? (
          <CheckboxInput
            label={name ? t("attachNamed", { name }) : t("attachThis")}
            description={t("attachHint")}
            value={draft.withPage}
            isDisabled={isSending}
            onChange={(withPage) => change({ withPage })}
          />
        ) : (
          <p className="text-sm text-fg-muted">{t("notAttached")}</p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("close")} onClick={onClose} />
          <Button type="submit" variant="primary" label={t("submit")} isLoading={isSending} />
        </div>
      </form>
    </Dialog>
  );
}
