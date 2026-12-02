"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ChatLayout, ChatMessageList, ChatSystemMessage } from "@astryxdesign/core/Chat";
import { ArrowLeft, MoreHorizontal, Search } from "@/ui/icons/lucide";
import {
  CHAT_ACTIONS,
  CHAT_HISTORY_BATCH,
  CHAT_VIEWS,
  MESSAGE_STATES,
} from "@/entities/messaging/messaging.constants";
import type { CHAT_PICKERS } from "@/entities/messaging/messaging.constants";
import { availableMessage, chatTimestamp } from "@/entities/messaging/messaging.preview";
import type { ChatDraft, ChatMedia, ChatThread } from "@/entities/messaging/messaging.types";
import type { MessagingController } from "../hooks/useMessaging";
import type { MessageDialogAction } from "./MessageActionDialog";
import { CHAT_PRESENTATION } from "../shared/messaging.presentation";
import { MessageComposer } from "./MessageComposer";
import { MessageRow } from "./MessageRow";
import {
  MessagingInternationalization,
  type MessagingComponentMessages,
} from "./MessagingInternationalization";
type Picker = (typeof CHAT_PICKERS)[keyof typeof CHAT_PICKERS];
export function ConversationPane({
  componentMessages,
  thread,
  draft,
  chat,
  unreadFrom,
  onBack,
  onDraftChange,
  onPicker,
  onAction,
  onPreview,
}: {
  componentMessages: MessagingComponentMessages;
  thread: ChatThread;
  draft: ChatDraft;
  chat: MessagingController;
  unreadFrom: string | null;
  onBack: () => void;
  onDraftChange: (change: Partial<ChatDraft>) => void;
  onPicker: (kind: Picker) => void;
  onAction: (kind: MessageDialogAction, messageId: string) => void;
  onPreview: (media: ChatMedia) => void;
}) {
  const t = useTranslations("messaging");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [view, setView] = useState<string>(CHAT_VIEWS.ALL);
  const [limit, setLimit] = useState(CHAT_HISTORY_BATCH);
  const allMessages = chat.model.messages.filter((item) => item.threadId === thread.id && !item.hidden);
  const matching = allMessages.filter(
    (item) =>
      (view === CHAT_VIEWS.ALL ||
        (availableMessage(item) && (view === CHAT_VIEWS.SAVED ? item.saved : item.media.length > 0))) &&
      (!query.trim() ||
        (availableMessage(item) &&
          `${item.text} ${item.media.map((media) => media.name).join(" ")}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()))),
  );
  const messages = matching.slice(-limit);
  const busy = allMessages.some((item) => item.state === MESSAGE_STATES.SENDING);
  const reply = chat.model.messages.find((item) => item.id === draft.replyToId);
  return (
    <MessagingInternationalization messages={componentMessages}>
      <header className="flex items-center gap-2 border-b border-border px-3 py-2">
        <div className="lg:hidden">
          <IconButton
            size="sm"
            variant="ghost"
            label={t("back")}
            tooltip={t("back")}
            icon={<Icon icon={ArrowLeft} size="sm" />}
            onClick={() => onBack()}
          />
        </div>
        <Avatar name={thread.name} size="sm" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{thread.name}</h2>
          <p className="truncate text-xs text-fg-muted">
            {t(`roles.${thread.role}`)}
            {t("separator")}
            {thread.context}
          </p>
        </div>
        <IconButton
          size="sm"
          variant="ghost"
          label={t("searchConversation")}
          tooltip={t("searchConversation")}
          icon={<Icon icon={Search} size="sm" />}
          onClick={() => {
            setSearchOpen(!searchOpen);
            setQuery("");
          }}
        />
        <DropdownMenu
          presentation="adaptive"
          alignment={CHAT_PRESENTATION.MENU_ALIGNMENT}
          hasChevron={false}
          renderTrigger={(props) => (
            <IconButton
              {...props}
              label={t("conversationMenu")}
              tooltip={t("conversationMenu")}
              variant="ghost"
              icon={<Icon icon={MoreHorizontal} size="sm" />}
            />
          )}
          items={[
            ...Object.values(CHAT_VIEWS).map((value) => ({
              label: t(`views.${value}`),
              onClick: () => {
                setView(value);
                setSearchOpen(value !== CHAT_VIEWS.ALL);
                setQuery("");
              },
            })),
            {
              label: t(thread.pinned ? "unpin" : "pin"),
              onClick: () => chat.execute({ kind: CHAT_ACTIONS.PIN, threadId: thread.id }),
            },
            {
              label: t(thread.muted ? "unmute" : "mute"),
              onClick: () => chat.execute({ kind: CHAT_ACTIONS.MUTE, threadId: thread.id }),
            },
            {
              label: t(thread.receiptsEnabled ? "hideReceipts" : "showReceipts"),
              onClick: () => chat.execute({ kind: CHAT_ACTIONS.RECEIPTS, threadId: thread.id }),
            },
          ]}
        />
      </header>
      {searchOpen ? (
        <div className="grid gap-2 border-b border-border bg-surface p-2 sm:grid-cols-2">
          <TextInput
            label={t("searchConversation")}
            placeholder={t("searchConversation")}
            isLabelHidden
            size="sm"
            value={query}
            onChange={(value) => {
              setQuery(value);
              setLimit(CHAT_HISTORY_BATCH);
            }}
          />
          <Selector
            label={t("viewMessages")}
            isLabelHidden
            size="sm"
            value={view}
            onChange={(value) => {
              setView(value);
              setLimit(CHAT_HISTORY_BATCH);
            }}
            options={Object.values(CHAT_VIEWS).map((value) => ({
              value,
              label: t(`views.${value}`),
            }))}
          />
        </div>
      ) : null}
      <div className="flex h-[calc(100dvh-14rem)] min-h-80 flex-col sm:h-128">
        <ChatLayout
          density={CHAT_PRESENTATION.DENSITY}
          composer={
            <>
              {chat.typing === thread.id ? (
                <p role="status" className="px-4 py-2 text-xs text-fg-muted">
                  {t("typing", { name: thread.name })}
                </p>
              ) : null}
              {chat.error ? (
                <p
                  role="alert"
                  className="mx-4 my-2 rounded-control bg-danger-subtle p-3 text-sm text-danger"
                >
                  {t(`errors.${chat.error}`)}
                </p>
              ) : null}
              {!chat.online ? <p className="px-4 py-2 text-xs text-warning">{t("offlineNotice")}</p> : null}
              <MessageComposer
                draft={draft}
                busy={busy}
                reply={
                  draft.replyToId
                    ? reply && availableMessage(reply)
                      ? reply.text || t("mediaMessage")
                      : t("quoteUnavailable")
                    : null
                }
                onChange={onDraftChange}
                onSend={() => chat.send(thread.id)}
                onPicker={onPicker}
              />
              <p className="sr-only">
                {t("recallPolicy")}
                {!thread.receiptsEnabled ? t("receiptsHidden") : null}
              </p>
            </>
          }
        >
          <div className="min-h-64 flex-1">
            {messages.length ? (
              <div className="p-2 sm:p-3" tabIndex={0} role="region" aria-label={t("transcript")}>
                {matching.length > limit ? (
                  <div className="mb-4 flex justify-center">
                    <Button
                      variant="ghost"
                      label={t("olderMessages")}
                      onClick={() => setLimit((current) => current + CHAT_HISTORY_BATCH)}
                    />
                  </div>
                ) : null}
                <ChatMessageList density={CHAT_PRESENTATION.DENSITY} align="top">
                  {messages.map((message) => (
                    <div key={message.id}>
                      {message.id === unreadFrom ? (
                        <ChatSystemMessage variant="divider">{t("newMessages")}</ChatSystemMessage>
                      ) : null}
                      <MessageRow
                        message={message}
                        thread={thread}
                        messages={chat.model.messages}
                        now={chatTimestamp(chat.model.sequence)}
                        chat={chat}
                        onReply={(replyToId) => chat.updateDraft(thread.id, { replyToId })}
                        onAction={(kind, messageId) => onAction(kind, messageId)}
                        onPreview={onPreview}
                      />
                    </div>
                  ))}
                </ChatMessageList>
              </div>
            ) : (
              <div className="p-6">
                <EmptyState
                  title={t(allMessages.length ? "noResults" : "noMessages")}
                  description={t("conversationEmptyHint")}
                />
              </div>
            )}
          </div>
        </ChatLayout>
      </div>
    </MessagingInternationalization>
  );
}
