"use client";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { CHAT_PREVIEW_WIDTH, CHAT_PICKER_WIDTH } from "@/entities/messaging/messaging.constants";
import type { ChatMedia, ChatThread } from "@/entities/messaging/messaging.types";
import { MessageMedia } from "./MessageMedia";
export function ChatImagePreview({ media, onClose }: { media: ChatMedia; onClose: () => void }) {
  const t = useTranslations("messaging");
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      width={CHAT_PREVIEW_WIDTH}
    >
      <DialogHeader
        title={t("previewImage")}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      />
      <div className="p-4">
        <MessageMedia media={media} isExpanded />
      </div>
    </Dialog>
  );
}
export function ChatContactPicker({
  threads,
  onClose,
  onOpenThread,
}: {
  threads: ChatThread[];
  onClose: () => void;
  onOpenThread: (id: string) => void;
}) {
  const t = useTranslations("messaging");
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      width={CHAT_PICKER_WIDTH}
    >
      <DialogHeader
        title={t("newConversation")}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      />
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm text-fg-muted">{t("knownContacts")}</p>
        {threads.map((item) => (
          <Button key={item.id} label={item.name} onClick={() => onOpenThread(item.id)} />
        ))}
      </div>
    </Dialog>
  );
}
