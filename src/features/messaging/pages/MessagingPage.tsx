"use client";

import { useEffect, useEffectEvent, useState } from "react";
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
import type { ChatMedia, ChatMessage } from "@/entities/messaging/messaging.types";
import type { AreaId } from "@/shared/navigation/appAreas.types";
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
/** The first message of the thread the viewer had not read, so the transcript can mark where "new" starts. */
function firstUnreadMessageId(
  messages: readonly ChatMessage[],
  threadId: string,
  unread: number,
): string | null {
  return (
    messages
      .filter((item) => item.threadId === threadId && item.sender === MESSAGE_SENDERS.PEER && !item.hidden)
      .slice(-unread)[0]?.id ?? null
  );
}
type PageProps = {
  componentMessages: MessagingComponentMessages;
  area: AreaId;
  /** The thread a link points at (the bell, a notification row); a new link remounts the page on it. */
  initialThreadId: string | null;
};
export function MessagingPage(props: PageProps) {
  return <MessagingWorkspace key={props.initialThreadId ?? ""} {...props} />;
}
function MessagingWorkspace({ componentMessages, area, initialThreadId }: PageProps) {
  const t = useTranslations("messaging");
  const chat = useMessaging(area);
  const localMedia = useLocalChatMedia();
  const linked = chat.model.threads.find((item) => item.id === initialThreadId);
  const [openId, setOpenId] = useState<string | null>(linked?.id ?? null);
  const [linkDismissed, setLinkDismissed] = useState(false);
  const [inboxQuery, setInboxQuery] = useState("");
  const [inboxFilter, setInboxFilter] = useState<string>(CHAT_FILTERS.ALL);
  const [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY);
  const [picker, setPicker] = useState<Picker | null>(null);
  const [preview, setPreview] = useState<ChatMedia | null>(null);
  const [action, setAction] = useState<{ kind: MessageDialogAction; messageId: string } | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(false);
  const [unreadFrom, setUnreadFrom] = useState<string | null>(() =>
    linked?.unread ? firstUnreadMessageId(chat.model.messages, linked.id, linked.unread) : null,
  );
  // Arriving through a link opens the thread, which is what marks it read.
  const readLinked = useEffectEvent(() => {
    if (linked) {
      chat.execute({ kind: CHAT_ACTIONS.OPEN, threadId: linked.id });
    }
  });
  useEffect(() => {
    readLinked();
  }, []);
  const thread = chat.model.threads.find((item) => item.id === openId);
  const draft = (openId ? chat.drafts[openId] : undefined) ?? EMPTY_CHAT_DRAFT;
  const actionMessage = chat.model.messages.find((item) => item.id === action?.messageId && !item.hidden);
  function openThread(id: string) {
    const target = chat.model.threads.find((item) => item.id === id);
    setUnreadFrom(target?.unread ? firstUnreadMessageId(chat.model.messages, id, target.unread) : null);
    chat.execute({ kind: CHAT_ACTIONS.OPEN, threadId: id });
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
  function startConversation(peerId: string) {
    const result = chat.execute({ kind: CHAT_ACTIONS.START, peerId });
    if (result.ok && result.threadId) {
      openThread(result.threadId);
      setStartOpen(false);
    }
  }
  function reset() {
    localMedia.clear();
    chat.resetSimulation();
    setOpenId(null);
    setInboxQuery("");
    setInboxFilter(CHAT_FILTERS.ALL);
    setScreen(SCREEN_STATES.READY);
    setAction(null);
    setPreview(null);
    setPicker(null);
    setUnreadFrom(null);
  }
  const shown: ScreenState =
    screen !== SCREEN_STATES.READY
      ? screen
      : initialThreadId && !linked && !linkDismissed
        ? SCREEN_STATES.NOT_FOUND
        : chat.model.threads.length
          ? SCREEN_STATES.READY
          : SCREEN_STATES.EMPTY;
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
            isDisabled={!chat.contacts.length}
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
            isDisabled={!chat.contacts.length}
            icon={<Icon icon={MessageSquare} size="sm" />}
            onClick={() => setStartOpen(true)}
          />
        </div>
      </header>
      <p className="text-xs text-fg-subtle">{t("previewShortNotice")}</p>

      {shown === SCREEN_STATES.LOADING ? (
        <div aria-busy="true" className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-96 rounded-card lg:col-span-2" />
        </div>
      ) : shown !== SCREEN_STATES.READY ? (
        <EmptyState
          title={t(`screens.${shown}`)}
          description={t(`screenHints.${shown}`)}
          actions={
            shown === SCREEN_STATES.EMPTY ? (
              <Button
                variant="primary"
                label={t("newConversation")}
                isDisabled={!chat.contacts.length}
                onClick={() => setStartOpen(true)}
              />
            ) : (
              <Button
                variant="primary"
                label={t(shown === SCREEN_STATES.ERROR ? "retry" : "backToMessages")}
                onClick={() => {
                  setScreen(SCREEN_STATES.READY);
                  setLinkDismissed(true);
                }}
              />
            )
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
          <MessagingScenarios chat={chat} screen={screen} onScreen={setScreen} onReset={reset} />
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
              contacts={chat.contacts}
              onClose={() => setStartOpen(false)}
              onPick={startConversation}
            />
          ) : null}
        </MessagingInternationalization>
      ) : null}
    </div>
  );
}
