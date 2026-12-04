"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { CHAT_ACTIONS, CHAT_PICKER_WIDTH, CHAT_TEXT_LIMIT } from "@/entities/messaging/messaging.constants";
import type { ChatCommand, ChatError, ChatMessage, ChatResult } from "@/entities/messaging/messaging.types";
export type MessageDialogAction =
  typeof CHAT_ACTIONS.EDIT | typeof CHAT_ACTIONS.RECALL | typeof CHAT_ACTIONS.HIDE;
export function MessageActionDialog({
  message,
  kind,
  execute,
  onClose,
}: {
  message: ChatMessage;
  kind: MessageDialogAction;
  execute: (command: ChatCommand) => ChatResult;
  onClose: () => void;
}) {
  const t = useTranslations("messaging");
  const [text, setText] = useState(message.text);
  const [error, setError] = useState<ChatError | null>(null);
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      purpose="form"
      width={CHAT_PICKER_WIDTH}
    >
      <DialogHeader
        title={t(`actions.${kind}`)}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      />
      <form
        className="flex flex-col gap-4 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const result = execute(
            kind === CHAT_ACTIONS.EDIT
              ? { kind, messageId: message.id, text }
              : { kind, messageId: message.id },
          );
          if (result.ok) {
            onClose();
          } else {
            setError(result.error);
          }
        }}
      >
        <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t(`impacts.${kind}`)}</p>
        {kind === CHAT_ACTIONS.EDIT ? (
          <TextArea
            label={t("messageText")}
            value={text}
            onChange={setText}
            htmlMaxLength={CHAT_TEXT_LIMIT}
          />
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {t(`errors.${error}`)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant={kind === CHAT_ACTIONS.EDIT ? "primary" : "destructive"}
            label={t(`actions.${kind}`)}
          />
        </div>
      </form>
    </Dialog>
  );
}
