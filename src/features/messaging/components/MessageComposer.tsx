"use client";

import { useTranslations } from "next-intl";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Icon } from "@astryxdesign/core/Icon";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Plus, Send, X } from "@/ui/icons/lucide";
import { CHAT_MAX_MEDIA, CHAT_PICKERS, CHAT_TEXT_LIMIT } from "@/entities/messaging/messaging.constants";
import type { ChatDraft } from "@/entities/messaging/messaging.types";
import { CHAT_PRESENTATION } from "../shared/messaging.presentation";
import { MessageMedia } from "./MessageMedia";

type Picker = (typeof CHAT_PICKERS)[keyof typeof CHAT_PICKERS];
export function MessageComposer({
  draft,
  busy,
  reply,
  onChange,
  onSend,
  onPicker,
}: {
  draft: ChatDraft;
  busy: boolean;
  reply: string | null;
  onChange: (change: Partial<ChatDraft>) => void;
  onSend: () => void;
  onPicker: (kind: Picker) => void;
}) {
  const t = useTranslations("messaging");
  const disabled = busy || (!draft.text.trim() && !draft.media.length) || draft.text.length > CHAT_TEXT_LIMIT;
  return (
    <div className="border-t border-border bg-surface px-3 py-2">
      {reply ? (
        <div className="mb-2 flex items-center gap-2 rounded-control border-l-2 border-brand bg-info-subtle py-1 pr-1 pl-2">
          <p className="min-w-0 flex-1 truncate text-xs text-fg-brand">{t("replyingTo", { text: reply })}</p>
          <IconButton
            label={t("cancelReply")}
            tooltip={t("cancelReply")}
            icon={<Icon icon={X} size="sm" />}
            size="sm"
            variant="ghost"
            isDisabled={busy}
            onClick={() => onChange({ replyToId: null })}
          />
        </div>
      ) : null}
      {draft.media.length ? (
        <div className="mb-2 flex flex-wrap items-start gap-2">
          {draft.media.map((item) => (
            <div key={item.id} className="max-w-32 rounded-control border border-border p-1">
              <MessageMedia media={item} isCompact />
              <Button
                variant="ghost"
                size="sm"
                label={t("removeAttachment")}
                isDisabled={busy}
                onClick={() => onChange({ media: draft.media.filter((media) => media.id !== item.id) })}
              />
            </div>
          ))}
        </div>
      ) : null}
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!disabled) {
            onSend();
          }
        }}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (!disabled) {
              onSend();
            }
          }
        }}
      >
        <DropdownMenu
          presentation="adaptive"
          alignment={CHAT_PRESENTATION.MENU_ALIGNMENT}
          renderTrigger={(props) => (
            <IconButton
              {...props}
              label={t("addMedia")}
              tooltip={t("addMedia")}
              icon={<Icon icon={Plus} size="sm" />}
              variant="ghost"
              size="sm"
              isDisabled={busy}
            />
          )}
          items={Object.values(CHAT_PICKERS).map((kind) => ({
            label: t(`pickers.${kind}`),
            isDisabled: kind !== CHAT_PICKERS.EMOJI && draft.media.length >= CHAT_MAX_MEDIA,
            onClick: () => onPicker(kind),
          }))}
        />
        <TextArea
          label={t("messageText")}
          isLabelHidden
          value={draft.text}
          onChange={(text) => onChange({ text })}
          isDisabled={busy}
          placeholder={t("placeholder")}
          rows={1}
          size="sm"
          htmlMaxLength={CHAT_TEXT_LIMIT}
          containerClassName="min-w-0 flex-1"
        />
        <IconButton
          type="submit"
          variant="primary"
          size="sm"
          icon={<Icon icon={Send} size="sm" />}
          label={t("send")}
          tooltip={t("send")}
          isLoading={busy}
          isDisabled={disabled}
        />
      </form>
    </div>
  );
}
