"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { MessageSquare } from "@/ui/icons/lucide";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import { cn } from "@/ui/lib/cn";
import {
  CHAT_ACTIONS,
  CHAT_ERRORS,
  CHAT_FILTERS,
  CHAT_MAX_MEDIA,
  type CHAT_PICKERS,
  MESSAGE_SENDERS,
} from "@/entities/messaging/messaging.constants";
import { EMPTY_CHAT_DRAFT } from "@/entities/messaging/messaging.fixtures";
import type { ChatMedia } from "@/entities/messaging/messaging.types";
import { useMessaging } from "../hooks/useMessaging";
import { useLocalChatMedia } from "../hooks/useLocalChatMedia";
import { ConversationInbox } from "../components/ConversationInbox";

import type { MessageDialogAction } from "../components/MessageActionDialog";
const ConversationPane = dynamic(
  () => import("../components/ConversationPane").then((module) => module.ConversationPane),
  { loading: () => <Skeleton className="h-128 rounded-control" /> },
);
const ChatMediaPicker = dynamic(() =>
  import("../components/ChatMediaPicker").then((module) => module.ChatMediaPicker),
);
const MessageActionDialog = dynamic(() =>
  import("../components/MessageActionDialog").then((module) => module.MessageActionDialog),
);

const MessagingScenarios = dynamic(() =>
  import("../components/MessagingScenarios").then((module) => module.MessagingScenarios),
);
const ChatImagePreview = dynamic(() =>
  import("../components/ChatAuxiliaryDialogs").then((module) => module.ChatImagePreview),
);
const ChatContactPicker = dynamic(() =>
  import("../components/ChatAuxiliaryDialogs").then((module) => module.ChatContactPicker),
);

import type { MessagingComponentMessages } from "../components/MessagingInternationalization";
const MessagingInternationalization = dynamic(() =>
  import("../components/MessagingInternationalization").then(
    (module) => module.MessagingInternationalization,
  ),
);

type Picker = (typeof CHAT_PICKERS)[keyof typeof CHAT_PICKERS];
export function MessagingPage({ componentMessages }: { componentMessages: MessagingComponentMessages }) {
  return <MessagingWorkspace componentMessages={componentMessages} />;
}
function MessagingWorkspace({ componentMessages }: { componentMessages: MessagingComponentMessages }) {
  const t = useTranslations("messaging");
  const chat = useMessaging();
  const localMedia = useLocalChatMedia();
  const [openId, setOpenId] = useState<string | null>(null);
  const [inboxQuery, setInboxQuery] = useState("");
  const [inboxFilter, setInboxFilter] = useState<string>(CHAT_FILTERS.ALL);
  const [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [preview, setPreview] = useState<ChatMedia | null>(null);
  const [action, setAction] = useState<{ kind: MessageDialogAction; messageId: string } | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(false);
  const [unreadFrom, setUnreadFrom] = useState<string | null>(null);
  const thread = chat.model.threads.find((item) => item.id === openId);
  const draft = (openId ? chat.drafts[openId] : undefined) ?? EMPTY_CHAT_DRAFT;
  const actionMessage = chat.model.messages.find((item) => item.id === action?.messageId && !item.hidden);
  function openThread(id: string) {
    const target = chat.model.threads.find((item) => item.id === id);
    const unread = target?.unread ?? 0;
    setUnreadFrom(
      unread
        ? (chat.model.messages
            .filter((item) => item.threadId === id && item.sender === MESSAGE_SENDERS.PEER && !item.hidden)
            .slice(-unread)[0]?.id ?? null)
        : null,
    );
    chat.execute({ kind: CHAT_ACTIONS.OPEN, threadId: id });
    chat.setTyping(null);
    setOpenId(id);
  }
  function addMedia(media: ChatMedia[]) {
    if (
      !openId ||
      draft.media.length + media.length > CHAT_MAX_MEDIA ||
      media.some((item) => draft.media.some((existing) => existing.id === item.id))
    ) {
      chat.setError(CHAT_ERRORS.MEDIA);
      return false;
    }
    chat.updateDraft(openId, { media: [...draft.media, ...media] });
    return true;
  }
  function reset() {
    localMedia.clear();
    chat.reset();
    setOpenId(null);
    setInboxQuery("");
    setInboxFilter(CHAT_FILTERS.ALL);
    setScreen(SCREEN_STATES.READY);
    setAction(null);
    setPreview(null);
    setPicker(null);
    setUnreadFrom(null);
  }
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-fg">{t("title")}</h1>
          <p className="mt-1 hidden text-xs text-fg-muted sm:block">{t("description")}</p>
        </div>
        <div className="hidden sm:block">
          <Button
            variant="primary"
            size="sm"
            label={t("newConversation")}
            icon={<Icon icon={MessageSquare} size="sm" />}
            onClick={() => setStartOpen(true)}
          />
        </div>
        <div className="sm:hidden">
          <IconButton
            variant="primary"
            size="sm"
            label={t("newConversation")}
            tooltip={t("newConversation")}
            icon={<Icon icon={MessageSquare} size="sm" />}
            onClick={() => setStartOpen(true)}
          />
        </div>
      </header>
      <p className="text-xs text-fg-subtle">{t("previewShortNotice")}</p>

      {screen === SCREEN_STATES.LOADING ? (
        <div aria-busy="true" className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-96 rounded-card lg:col-span-2" />
        </div>
      ) : screen !== SCREEN_STATES.READY ? (
        <EmptyState
          title={t(`screens.${screen}`)}
          description={t(`screenHints.${screen}`)}
          actions={
            <Button
              variant="primary"
              label={t(screen === SCREEN_STATES.ERROR ? "retry" : "backToMessages")}
              onClick={() => setScreen(SCREEN_STATES.READY)}
            />
          }
        />
      ) : (
        <div className="grid min-w-0 overflow-hidden rounded-card border border-border bg-surface lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div className={cn("min-w-0 border-border lg:block lg:border-r", openId && "hidden")}>
            <ConversationInbox
              threads={chat.model.threads}
              messages={chat.model.messages}
              drafts={chat.drafts}
              openId={openId}
              query={inboxQuery}
              filter={inboxFilter}
              onQuery={setInboxQuery}
              onFilter={setInboxFilter}
              onOpen={openThread}
            />
          </div>
          <section
            className={cn("flex min-w-0 flex-col", !openId && "hidden lg:flex")}
            aria-label={t("conversation")}
          >
            {thread ? (
              <ConversationPane
                componentMessages={componentMessages}
                key={thread.id}
                thread={thread}
                draft={draft}
                chat={chat}
                unreadFrom={unreadFrom}
                onBack={() => setOpenId(null)}
                onPicker={setPicker}
                onAction={(kind, messageId) => setAction({ kind, messageId })}
                onPreview={setPreview}
                onDraftChange={(change) => {
                  if (change.media) {
                    localMedia.release(
                      draft.media.filter((item) => !change.media?.some((kept) => kept.id === item.id)),
                    );
                  }
                  chat.updateDraft(thread.id, change);
                }}
              />
            ) : (
              <div className="grid min-h-96 place-items-center p-8">
                <EmptyState
                  icon={<Icon icon={MessageSquare} size="lg" />}
                  title={t("pickConversation")}
                  description={t("pickHint")}
                />
              </div>
            )}
          </section>
        </div>
      )}
      <details
        className="rounded-control border border-border bg-surface-sunken p-3"
        onToggle={(event) => setScenariosOpen(event.currentTarget.open)}
      >
        <summary className="cursor-pointer text-xs font-medium text-fg-muted">{t("scenarios")}</summary>
        {scenariosOpen ? (
          <MessagingScenarios
            chat={chat}
            threadId={openId}
            screen={screen}
            onScreen={setScreen}
            onReset={reset}
          />
        ) : null}
      </details>
      {picker || preview || action || startOpen ? (
        <MessagingInternationalization messages={componentMessages}>
          {picker && thread ? (
            <ChatMediaPicker
              kind={picker}
              remaining={CHAT_MAX_MEDIA - draft.media.length}
              onFiles={(files) => {
                const media = localMedia.create(files, CHAT_MAX_MEDIA - draft.media.length);
                return media ? addMedia(media) : false;
              }}
              onMedia={(item) => addMedia([item])}
              onEmoji={(emoji) => chat.updateDraft(thread.id, { text: draft.text + emoji })}
              onClose={() => setPicker(null)}
            />
          ) : null}
          {preview ? <ChatImagePreview media={preview} onClose={() => setPreview(null)} /> : null}
          {action && actionMessage ? (
            <MessageActionDialog
              key={action.messageId + action.kind}
              message={actionMessage}
              kind={action.kind}
              execute={(command) => {
                const result = chat.execute(command);
                if (result.ok) {
                  if (command.kind === CHAT_ACTIONS.RECALL) {
                    localMedia.release(actionMessage.media);
                  }
                  setPreview(null);
                }
                return result;
              }}
              onClose={() => setAction(null)}
            />
          ) : null}
          {startOpen ? (
            <ChatContactPicker
              threads={chat.model.threads}
              onClose={() => setStartOpen(false)}
              onOpenThread={(id) => {
                openThread(id);
                setStartOpen(false);
              }}
            />
          ) : null}
        </MessagingInternationalization>
      ) : null}
    </div>
  );
}
