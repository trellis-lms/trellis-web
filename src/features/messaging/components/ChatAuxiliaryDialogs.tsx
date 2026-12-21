"use client";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { CHAT_PREVIEW_WIDTH, CHAT_PICKER_WIDTH } from "@/entities/messaging/messaging.constants";
import type { ChatContact, ChatMedia } from "@/entities/messaging/messaging.types";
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
  contacts,
  onClose,
  onPick,
}: {
  contacts: ChatContact[];
  onClose: () => void;
  onPick: (contactId: string) => void;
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
        {contacts.length ? (
          contacts.map((item) => (
            <Button
              key={item.id}
              label={t("contactLabel", { name: item.name, classes: item.classes.join(t("separator")) })}
              onClick={() => onPick(item.id)}
            />
          ))
        ) : (
          <p className="text-sm text-fg-subtle">{t("noContacts")}</p>
        )}
      </div>
    </Dialog>
  );
}
